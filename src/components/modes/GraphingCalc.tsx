import { useState, useMemo, useRef, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter, ZAxis } from 'recharts';
import * as math from 'mathjs';
import { Camera, Plus, Trash2, Info, Activity, Download, Palette } from 'lucide-react';
import { haptic } from '../../lib/utils';
import html2canvas from 'html2canvas';
import { useAppState } from '../../context/StateContext';
import { useSettings } from '../../context/SettingsContext';

export interface FunctionEntry {
  id: string;
  expression: string;
  color: string;
  visible: boolean;
}

interface AnalysisResults {
  roots: number[];
  extrema: { x: number; y: number; type: 'max' | 'min' }[];
  area: number;
  yIntercept: number | null;
}

interface GraphingCalcProps {
  initialValue?: string;
  onScan?: () => void;
}

const COLORS = [
  'var(--text-primary)', 
  '#ef4444', // Red
  '#3b82f6', // Blue
  '#10b981', // Green
  '#8b5cf6', // Purple
  '#f59e0b', // Orange
];

export default function GraphingCalc({ initialValue, onScan }: GraphingCalcProps) {
  const { graphing, updateGraphingState } = useAppState();
  const { settings } = useSettings();
  const functions = graphing.functions;
  const range = graphing.range;
  const is3D = graphing.is3D;

  const setFunctions = (fn: FunctionEntry[]) => updateGraphingState({ functions: fn });
  const setRange = (r: typeof range) => updateGraphingState({ range: r });
  const setIs3D = (v: boolean) => updateGraphingState({ is3D: v });

  const [rotation, setRotation] = useState({ pitch: 0.5, yaw: 0.5 });
  const [isDragging, setIsDragging] = useState(false);
  const lastMousePos = useRef({ x: 0, y: 0 });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartContainerRef = useRef<HTMLDivElement>(null);

  // When a scan updates the initialValue, add it to functions
  useEffect(() => {
    if (initialValue && initialValue !== functions[0]?.expression) {
      setFunctions([{ id: Math.random().toString(), expression: initialValue, color: COLORS[0], visible: true }]);
    }
  }, [initialValue]);

  const cleanExpression = (expr: string) => {
    let cleaned = expr.replace(/π/g, 'pi').replace(/φ/g, 'phi');
    if (cleaned.includes('=')) {
      const parts = cleaned.split('=');
      if (parts.length === 2) {
        const lhs = parts[0].trim();
        const rhs = parts[1].trim();
        // If it's something like y = x^2, return x^2
        if (lhs === 'y' || lhs === 'f(x)') return rhs;
        if (rhs === 'y' || rhs === 'f(x)') return lhs;
        
        // Otherwise, it's an implicit equation: f(x, y) = 0
        return `(${lhs}) - (${rhs})`;
      }
    }
    return cleaned;
  };

  const isImplicit = (expr: string) => {
    return expr.includes('=') && !expr.trim().startsWith('y=') && !expr.trim().startsWith('f(x)=') && !expr.trim().endsWith('=y') && !expr.trim().endsWith('=f(x)');
  };

  const data = useMemo(() => {
    if (is3D) return { lineData: [], scatterData: [] };
    const lineData: any[] = [];
    const scatterData: { id: string, color: string, points: any[] }[] = [];
    
    try {
      const activeFunctions = functions.filter(f => f.visible && f.expression.trim());
      
      const compiledFuncs = activeFunctions.map(f => {
        try {
          return {
            id: f.id,
            color: f.color,
            isImplicit: isImplicit(f.expression),
            fn: math.compile(cleanExpression(f.expression))
          };
        } catch (e) {
          return null;
        }
      }).filter(f => f !== null);

      if (compiledFuncs.length === 0) return { lineData: [], scatterData: [] };

      const minX = range.min;
      const maxX = range.max;
      const step = Math.max(0.01, range.step);
      
      const numPoints = Math.min(1000, Math.ceil((maxX - minX) / step));
      const actualStep = (maxX - minX) / numPoints;

      // Regular line functions
      for (let i = 0; i <= numPoints; i++) {
        const x = minX + i * actualStep;
        const point: any = { x };
        let added = false;
        
        compiledFuncs.filter((cf: any) => !cf.isImplicit).forEach((cf: any) => {
          try {
            const scope = { x };
            const y = cf.fn.evaluate(scope);
            if (typeof y === 'number' && isFinite(y)) {
              point[`y_${cf.id}`] = y;
              added = true;
            }
          } catch (e) {}
        });
        
        if (added) {
          lineData.push(point);
        }
      }

      // Implicit functions (marching squares approach)
      const implicitFuncs = compiledFuncs.filter((cf: any) => cf.isImplicit);
      if (implicitFuncs.length > 0) {
        // Evaluate over a grid
        const gridRes = 100;
        const yMin = -10, yMax = 10;
        const dx = (maxX - minX) / gridRes;
        const dy = (yMax - yMin) / gridRes;

        implicitFuncs.forEach((cf: any) => {
          const points = [];
          for (let i = 0; i < gridRes; i++) {
            for (let j = 0; j < gridRes; j++) {
              const x0 = minX + i * dx;
              const y0 = yMin + j * dy;
              
              try {
                const v00 = cf.fn.evaluate({ x: x0, y: y0 });
                const v10 = cf.fn.evaluate({ x: x0 + dx, y: y0 });
                const v01 = cf.fn.evaluate({ x: x0, y: y0 + dy });
                const v11 = cf.fn.evaluate({ x: x0 + dx, y: y0 + dy });
                
                // If there's a zero crossing in the cell, add a point
                if ((v00 > 0 && v10 <= 0) || (v00 <= 0 && v10 > 0) ||
                    (v00 > 0 && v01 <= 0) || (v00 <= 0 && v01 > 0)) {
                  points.push({ x: x0, y: y0 });
                }
              } catch (e) {}
            }
          }
          scatterData.push({ id: cf.id, color: cf.color, points });
        });
      }

    } catch (e) {}
    
    return { lineData, scatterData };
  }, [functions, range, is3D]);

  const analysis = useMemo(() => {
    if (is3D) return {};
    const results: Record<string, AnalysisResults> = {};

    functions.filter(f => f.visible && f.expression.trim() && !isImplicit(f.expression)).forEach(f => {
      try {
        const key = `y_${f.id}`;
        const points = data.lineData.filter(p => p[key] !== undefined);
        if (points.length < 2) return;

        const roots: number[] = [];
        const extrema: { x: number; y: number; type: 'max' | 'min' }[] = [];
        let area = 0;
        let yIntercept: number | null = null;

        for (let i = 0; i < points.length; i++) {
          const p = points[i];
          const x = p.x;
          const y = p[key];

          if (x === 0 || (i > 0 && points[i-1].x < 0 && x > 0)) {
            yIntercept = y;
          }

          if (i > 0) {
            const prevY = points[i-1][key];
            if ((prevY >= 0 && y <= 0) || (prevY <= 0 && y >= 0)) {
              if (Math.abs(y) < Math.abs(prevY)) roots.push(x);
              else roots.push(points[i-1].x);
            }
          }

          if (i > 0 && i < points.length - 1) {
            const prevY = points[i-1][key];
            const nextY = points[i+1][key];
            if (y > prevY && y > nextY) {
              extrema.push({ x, y, type: 'max' });
            } else if (y < prevY && y < nextY) {
              extrema.push({ x, y, type: 'min' });
            }
          }

          if (i > 0) {
            const dx = x - points[i-1].x;
            const avgY = (y + points[i-1][key]) / 2;
            area += avgY * dx;
          }
        }

        results[f.id] = {
          roots: Array.from(new Set(roots.map(r => parseFloat(r.toFixed(3))))),
          extrema,
          area: parseFloat(area.toFixed(4)),
          yIntercept: yIntercept !== null ? parseFloat(yIntercept.toFixed(4)) : null
        };
      } catch (e) {}
    });

    return results;
  }, [data, functions, is3D]);

  const addFunction = () => {
    haptic('light');
    const newId = Math.random().toString(36).substr(2, 9);
    const newColor = COLORS[functions.length % COLORS.length];
    setFunctions([...functions, { id: newId, expression: '', color: newColor, visible: true }]);
  };

  const removeFunction = (id: string) => {
    haptic('light');
    if (functions.length > 1) {
      setFunctions(functions.filter(f => f.id !== id));
    }
  };

  const updateFunction = (id: string, updates: Partial<FunctionEntry>) => {
    setFunctions(functions.map(f => f.id === id ? { ...f, ...updates } : f));
  };

  const handleExport = async () => {
    haptic('light');
    if (is3D && canvasRef.current) {
      const url = canvasRef.current.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = '3d-graph.png';
      a.click();
    } else if (chartContainerRef.current) {
      const canvas = await html2canvas(chartContainerRef.current, {
        backgroundColor: document.documentElement.classList.contains('dark') ? '#000' : '#fff',
      });
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = '2d-graph.png';
      a.click();
    }
  };

  useEffect(() => {
    if (is3D && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);
      
      try {
        const firstFn = functions.find(f => f.visible && f.expression.trim());
        if (!firstFn) {
          ctx.fillStyle = 'rgba(128, 128, 128, 0.2)';
          ctx.font = '12px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('Enter f(x,y) to visualize in 3D', width / 2, height / 2);
          return;
        }

        const cleaned = cleanExpression(firstFn.expression);
        const f = math.compile(cleaned);
        const isDark = document.documentElement.classList.contains('dark');
        const color = firstFn.color.startsWith('var') 
          ? (isDark ? '#E4E3E0' : '#141414') 
          : firstFn.color;
          
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        
        const scale = 30;
        const centerX = width / 2;
        const centerY = height / 2;
        
        const pitch = rotation.pitch;
        const yaw = rotation.yaw;
        
        const project = (x: number, y: number, z: number) => {
          let rx = x * Math.cos(yaw) - z * Math.sin(yaw);
          let rz = x * Math.sin(yaw) + z * Math.cos(yaw);
          let ry = y;

          let ry2 = ry * Math.cos(pitch) - rz * Math.sin(pitch);
          let rz2 = ry * Math.sin(pitch) + rz * Math.cos(pitch);

          const px = centerX + (rx * scale);
          const py = centerY - (ry2 * scale);
          return { px, py, depth: rz2 };
        };

        const axes = [
          { p1: [-5, 0, 0], p2: [5, 0, 0], color: 'rgba(255,0,0,0.3)', label: 'X' },
          { p1: [0, -5, 0], p2: [0, 5, 0], color: 'rgba(0,255,0,0.3)', label: 'Z' },
          { p1: [0, 0, -5], p2: [0, 0, 5], color: 'rgba(0,0,255,0.3)', label: 'Y' }
        ];

        axes.forEach(axis => {
          const start = project(axis.p1[0], axis.p1[1], axis.p1[2]);
          const end = project(axis.p2[0], axis.p2[1], axis.p2[2]);
          ctx.beginPath();
          ctx.strokeStyle = axis.color;
          ctx.moveTo(start.px, start.py);
          ctx.lineTo(end.px, end.py);
          ctx.stroke();
        });

        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.5;

        const bounds = 5;
        const step = 0.4;

        for (let x = -bounds; x <= bounds; x += step) {
          ctx.beginPath();
          for (let y = -bounds; y <= bounds; y += step) {
            try {
              const z = f.evaluate({ x, y });
              const { px, py } = project(x, z, y);
              if (y === -bounds) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            } catch (e) {}
          }
          ctx.stroke();
        }
        
        for (let y = -bounds; y <= bounds; y += step) {
          ctx.beginPath();
          for (let x = -bounds; x <= bounds; x += step) {
            try {
              const z = f.evaluate({ x, y });
              const { px, py } = project(x, z, y);
              if (x === -bounds) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            } catch (e) {}
          }
          ctx.stroke();
        }
      } catch (e) {}
    }
  }, [functions, is3D, rotation]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - lastMousePos.current.x;
    const dy = e.clientY - lastMousePos.current.y;
    
    setRotation(prev => ({
      yaw: prev.yaw + dx * 0.01,
      pitch: prev.pitch + dy * 0.01
    }));
    
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true);
    const touch = e.touches[0];
    lastMousePos.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    const touch = e.touches[0];
    const dx = touch.clientX - lastMousePos.current.x;
    const dy = touch.clientY - lastMousePos.current.y;
    
    setRotation(prev => ({
      yaw: prev.yaw + dx * 0.01,
      pitch: prev.pitch + dy * 0.01
    }));
    
    lastMousePos.current = { x: touch.clientX, y: touch.clientY };
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:gap-8 items-start">
        <div className="lg:col-span-4 space-y-4">
          <div className="border border-[var(--border-primary)] p-6 bg-[var(--bg-secondary)] space-y-4">
            <div className="flex justify-between items-center mb-2">
              <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">
                Functions {is3D ? '(3D uses f1)' : ''}
              </label>
              <div className="flex gap-2">
                <button 
                  onClick={() => { haptic('light'); setIs3D(false); }}
                  className={`px-2 py-1 text-[8px] font-mono uppercase tracking-widest border border-[var(--border-primary)] ${!is3D ? 'bg-[var(--text-primary)] text-[var(--bg-primary)]' : ''}`}
                >
                  2D
                </button>
                <button 
                  onClick={() => { haptic('light'); setIs3D(true); }}
                  className={`px-2 py-1 text-[8px] font-mono uppercase tracking-widest border border-[var(--border-primary)] ${is3D ? 'bg-[var(--text-primary)] text-[var(--bg-primary)]' : ''}`}
                >
                  3D
                </button>
              </div>
            </div>

            <div className="space-y-4 max-h-[200px] lg:max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {functions.map((f, index) => (
                <div key={f.id} className="flex items-center gap-3">
                  <button 
                    onClick={() => {
                      haptic('light');
                      const currIdx = COLORS.indexOf(f.color);
                      const nextIdx = (currIdx + 1) % COLORS.length;
                      updateFunction(f.id, { color: COLORS[nextIdx] });
                    }}
                    className="w-2 h-8 shrink-0 cursor-pointer hover:opacity-80 transition-opacity rounded-sm" 
                    style={{ backgroundColor: f.color.startsWith('var') ? 'currentColor' : f.color }} 
                    title="Click to change color"
                  />
                  <div className="flex-1 space-y-1">
                    <input 
                      type="text" 
                      value={f.expression}
                      onChange={(e) => updateFunction(f.id, { expression: e.target.value })}
                      className="w-full text-base font-mono bg-transparent border-b border-[var(--border-primary)]/10 focus:border-[var(--border-primary)] focus:ring-0 p-0"
                      placeholder={is3D ? "sin(x) * cos(y)" : "x^2 + y^2 = 25"}
                    />
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => removeFunction(f.id)}
                      className={`p-1 text-red-500 hover:bg-red-500/10 ${functions.length <= 1 ? 'opacity-0 pointer-events-none' : ''}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="flex justify-between items-center pt-2">
              <button
                onClick={addFunction}
                className="flex items-center gap-2 text-[9px] font-mono uppercase tracking-widest opacity-40 hover:opacity-100 transition-all"
              >
                <Plus className="w-3 h-3" />
                Add
              </button>
              {onScan && (
                <button 
                  onClick={() => {
                    haptic('medium');
                    onScan();
                  }}
                  className="flex items-center gap-1.5 text-[9px] font-mono uppercase tracking-widest opacity-40 hover:opacity-100 transition-opacity"
                >
                  <Camera className="w-3 h-3" />
                  Scan
                </button>
              )}
            </div>
          </div>

          {!is3D && (
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <label className="text-[7px] font-mono uppercase opacity-40">Min X</label>
                <input type="number" value={range.min} onChange={e => setRange({...range, min: parseFloat(e.target.value) || 0})} className="w-full bg-transparent border border-[var(--border-primary)]/10 p-1.5 text-[10px] font-mono" />
              </div>
              <div className="space-y-1">
                <label className="text-[7px] font-mono uppercase opacity-40">Max X</label>
                <input type="number" value={range.max} onChange={e => setRange({...range, max: parseFloat(e.target.value) || 0})} className="w-full bg-transparent border border-[var(--border-primary)]/10 p-1.5 text-[10px] font-mono" />
              </div>
              <div className="space-y-1">
                <label className="text-[7px] font-mono uppercase opacity-40">Step</label>
                <input type="number" value={range.step} onChange={e => setRange({...range, step: parseFloat(e.target.value) || 0.1})} className="w-full bg-transparent border border-[var(--border-primary)]/10 p-1.5 text-[10px] font-mono" />
              </div>
            </div>
          )}
          {is3D && (
            <div className="p-4 border border-[var(--border-primary)] bg-[var(--accent-muted)] text-[9px] font-mono uppercase tracking-widest text-[var(--text-primary)] opacity-60">
              Drag on the plot to rotate. 3D functions use x and y (e.g., z = sin(x)*cos(y)).
            </div>
          )}
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="border border-[var(--border-primary)] bg-[var(--bg-secondary)] h-[300px] lg:h-[450px] flex items-center justify-center p-2 relative">
            <div className="absolute top-2 right-2 flex items-center gap-2 opacity-30 z-10">
               <button onClick={handleExport} className="flex items-center gap-1 hover:opacity-100 transition-opacity" title="Export as PNG">
                 <Download className="w-3 h-3" />
               </button>
               <Info className="w-3 h-3" />
               <span className="text-[8px] font-mono">Real-time Render</span>
            </div>
            {is3D ? (
              <canvas 
                ref={canvasRef} 
                width={600} 
                height={450} 
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleMouseUp}
                className="w-full h-full object-contain cursor-move touch-none"
              />
            ) : (
              <div ref={chartContainerRef} className="w-full h-full">
                <ResponsiveContainer width="100%" height="100%">
                  {data.scatterData.length > 0 ? (
                    <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: 0 }}>
                      {settings.graphGrid !== 'none' && <CartesianGrid strokeDasharray={settings.graphGrid === 'dashed' ? "3 3" : "0"} stroke="var(--border-primary)" opacity={0.1} />}
                      <XAxis 
                        dataKey="x" 
                        stroke="var(--text-primary)" 
                        fontSize={8} 
                        type="number"
                        domain={[range.min, range.max]}
                        tick={{ fill: 'var(--text-primary)', opacity: 0.5 }}
                      />
                      <YAxis dataKey="y" stroke="var(--text-primary)" fontSize={8} tick={{ fill: 'var(--text-primary)', opacity: 0.5 }} type="number" />
                      <ZAxis range={[20, 20]} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-primary)', borderRadius: '0', fontSize: '8px', fontFamily: 'monospace', color: 'var(--text-primary)' }}
                        itemStyle={{ fontSize: '8px', padding: '2px 0' }}
                        cursor={{ strokeDasharray: '3 3' }}
                      />
                      {data.scatterData.map(f => (
                        <Scatter 
                          key={f.id} 
                          name={f.id} 
                          data={f.points} 
                          fill={f.color.startsWith('var') ? 'currentColor' : f.color} 
                          isAnimationActive={false} 
                        />
                      ))}
                    </ScatterChart>
                  ) : (
                    <LineChart data={data.lineData} margin={{ top: 10, right: 10, bottom: 10, left: 0 }}>
                      {settings.graphGrid !== 'none' && <CartesianGrid strokeDasharray={settings.graphGrid === 'dashed' ? "3 3" : "0"} stroke="var(--border-primary)" opacity={0.1} />}
                      <XAxis 
                        dataKey="x" 
                        stroke="var(--text-primary)" 
                        fontSize={8} 
                        type="number"
                        domain={[range.min, range.max]}
                        allowDataOverflow
                        tick={{ fill: 'var(--text-primary)', opacity: 0.5 }}
                      />
                      <YAxis stroke="var(--text-primary)" fontSize={8} tick={{ fill: 'var(--text-primary)', opacity: 0.5 }} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-primary)', borderRadius: '0', fontSize: '8px', fontFamily: 'monospace', color: 'var(--text-primary)' }}
                        labelStyle={{ fontWeight: 'bold', marginBottom: '4px', color: 'var(--text-primary)' }}
                        itemStyle={{ fontSize: '8px', padding: '2px 0' }}
                      />
                      {functions.filter(f => f.visible && !isImplicit(f.expression)).map(f => (
                        <Line 
                          key={f.id}
                          type="monotone" 
                          dataKey={`y_${f.id}`} 
                          name={f.expression || `f${f.id}`}
                          stroke={f.color.startsWith('var') ? 'currentColor' : f.color} 
                          dot={false} 
                          strokeWidth={2}
                          connectNulls
                          isAnimationActive={false}
                        />
                      ))}
                    </LineChart>
                  )}
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {!is3D && (
        <div className="border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-6 space-y-6 text-[var(--text-primary)]">
          <div className="flex items-center gap-2 border-b border-[var(--border-primary)]/10 pb-4">
            <Activity className="w-4 h-4" />
            <h3 className="text-xs font-mono uppercase tracking-widest">Curve Dynamics</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {functions.filter(f => f.visible && analysis[f.id]).map(f => {
              const res = analysis[f.id];
              return (
                <div key={f.id} className="space-y-4">
                  <div className="flex items-center gap-2">
                     <div className="w-2 h-2 rounded-full" style={{ backgroundColor: f.color.startsWith('var') ? 'currentColor' : f.color }} />
                     <span className="font-serif italic text-sm">{f.expression}</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <span className="text-[8px] font-mono uppercase opacity-40">Roots</span>
                      <div className="text-[9px] font-mono">
                        {res.roots.length > 0 ? res.roots.join(', ') : 'None'}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[8px] font-mono uppercase opacity-40">Y-Intercept</span>
                      <div className="text-[9px] font-mono">{res.yIntercept ?? 'N/A'}</div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[8px] font-mono uppercase opacity-40">Extrema</span>
                      <div className="space-y-1">
                        {res.extrema.length > 0 ? res.extrema.slice(0, 2).map((e, idx) => (
                          <div key={idx} className="text-[8px] font-mono flex gap-1">
                            <span className={e.type === 'max' ? 'text-green-500' : 'text-blue-500'}>
                              {e.type[0].toUpperCase()}:
                            </span>
                            ({e.x}, {e.y.toFixed(1)})
                          </div>
                        )) : <div className="text-[9px] font-mono">None</div>}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[8px] font-mono uppercase opacity-40">Area</span>
                      <div className="text-[10px] font-mono font-bold">{res.area}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
