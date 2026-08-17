import { useState, useRef, useEffect } from 'react';
import * as math from 'mathjs';
import { Plus, Minus, X, HelpCircle, Box } from 'lucide-react';
import { haptic } from '../../lib/utils';
import { useSettings } from '../../context/SettingsContext';

interface VectorCalcProps {
  initialState?: any;
}

export default function VectorCalc({ initialState }: VectorCalcProps) {
  const { settings } = useSettings();
  const [vecA, setVecA] = useState([0, 0, 0]);
  const [vecB, setVecB] = useState([0, 0, 0]);
  const [scalar, setScalar] = useState(1);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialState) {
      if (initialState.vecA) setVecA(initialState.vecA);
      if (initialState.vecB) setVecB(initialState.vecB);
      if (initialState.scalar) setScalar(initialState.scalar);
    }
  }, [initialState]);

  const updateVec = (vec: 'A' | 'B', idx: number, val: string) => {
    setError(null);
    let numVal = parseFloat(val);
    if (isNaN(numVal)) numVal = 0;
    // Limit vector components to +/- 1,000,000
    numVal = Math.max(-1000000, Math.min(1000000, numVal));
    if (vec === 'A') {
      const newV = [...vecA];
      newV[idx] = numVal;
      setVecA(newV);
    } else {
      const newV = [...vecB];
      newV[idx] = numVal;
      setVecB(newV);
    }
  };

  const calculate = (op: string) => {
    haptic('medium');
    setError(null);
    try {
      let res;
      const normA = math.norm(vecA) as number;
      const normB = math.norm(vecB) as number;

      if (op === 'add') res = math.add(vecA, vecB);
      if (op === 'sub') res = math.subtract(vecA, vecB);
      if (op === 'dot') res = math.dot(vecA, vecB);
      if (op === 'cross') res = math.cross(vecA, vecB);
      if (op === 'normA') res = normA;
      if (op === 'scalarA') res = math.multiply(vecA, scalar);
      if (op === 'scalarB') res = math.multiply(vecB, scalar);
      
      if (op === 'angle') {
        if (normA === 0 || normB === 0) throw new Error("Zero vector");
        const dot = math.dot(vecA, vecB) as number;
        const rad = math.acos(dot / (normA * normB)) as number;
        if (settings.angleUnit === 'deg') {
          res = `${(rad * (180 / Math.PI)).toFixed(2)}°`;
        } else {
          res = `${rad.toFixed(4)} rad`;
        }
      }
      
      if (op === 'project') {
        if (normB === 0) throw new Error("Cannot project onto zero vector");
        const dot = math.dot(vecA, vecB) as number;
        const factor = dot / (normB * normB);
        res = math.multiply(vecB, factor);
      }
      
      if (op === 'unitA') {
        if (normA === 0) throw new Error("Zero vector");
        res = math.divide(vecA, normA);
      }
      
      if (op === 'unitB') {
        if (normB === 0) throw new Error("Zero vector");
        res = math.divide(vecB, normB);
      }

      setResult(res);
    } catch (err: any) {
      setError(err.message || 'Operation failed');
      setResult(null);
    }
  };

  const renderVector = (v: number[], type: 'A' | 'B') => (
    <div className="space-y-4">
      <span className="font-serif italic text-lg text-[var(--text-primary)]">Vector {type}</span>
      <div className="flex gap-2 border-l border-r border-[var(--border-primary)] px-4 py-2">
        {v.map((val, i) => (
          <div key={i} className="flex-1 space-y-1">
            <div className="text-[8px] font-mono opacity-30 uppercase text-center text-[var(--text-primary)]">{['x', 'y', 'z'][i]}</div>
            <input 
              type="number"
              value={val}
              onChange={(e) => updateVec(type, i, e.target.value)}
              className="w-full bg-transparent border border-[var(--border-primary)]/10 p-2 text-center font-mono text-xs focus:border-[var(--border-primary)] focus:ring-0 text-[var(--text-primary)]"
            />
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-12 items-start">
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {renderVector(vecA, 'A')}
            {renderVector(vecB, 'B')}
          </div>

          <div className="max-w-[200px] space-y-2">
            <label className="text-[10px] font-mono uppercase tracking-widest opacity-40 text-[var(--text-primary)]">Scalar (s)</label>
            <input 
              type="number"
              value={scalar}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                if (isNaN(val)) setScalar(0);
                else setScalar(Math.max(-1000000, Math.min(1000000, val)));
              }}
              className="w-full bg-transparent border border-[var(--border-primary)] p-3 font-mono text-sm focus:ring-0 text-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-4">
            <label className="text-[10px] font-mono uppercase tracking-widest opacity-40 text-[var(--text-primary)]">Operations</label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              <button onClick={() => calculate('add')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">A + B</button>
              <button onClick={() => calculate('sub')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">A - B</button>
              <button onClick={() => calculate('dot')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">A · B</button>
              <button onClick={() => calculate('cross')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">A × B</button>
              <button onClick={() => calculate('normA')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">||A||</button>
              <button onClick={() => calculate('scalarA')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">s × A</button>
              <button onClick={() => calculate('scalarB')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">s × B</button>
              <button onClick={() => calculate('angle')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">Angle</button>
              <button onClick={() => calculate('project')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">Proj_B</button>
              <button onClick={() => calculate('unitA')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">Unit A</button>
              <button onClick={() => calculate('unitB')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">Unit B</button>
            </div>
          </div>
        </div>

        <div className="space-y-6 mt-6 lg:mt-0">
          <div className="flex flex-col gap-6">
            {error && (
              <div className="p-4 border border-red-500 bg-red-500/10 text-red-500 text-xs font-mono uppercase tracking-widest">
                {error}
              </div>
            )}
            {result !== null && (
              <div className="border border-[var(--border-primary)] p-6 bg-[var(--accent-muted)] h-fit text-[var(--text-primary)]">
                <div className="text-[10px] font-mono uppercase tracking-widest opacity-40 mb-4">Result</div>
                {Array.isArray(result) ? (
                  <div className="flex gap-4 border-l border-r border-[var(--border-primary)] px-4 py-2 bg-[var(--bg-secondary)]">
                    {result.map((val: number, i: number) => (
                      <div key={i} className="flex-1 text-center font-mono text-xl">{val.toFixed(3)}</div>
                    ))}
                  </div>
                ) : (
                  <div className="text-2xl font-mono p-2 bg-[var(--bg-secondary)] border border-[var(--border-primary)]/10">{result.toString()}</div>
                )}
              </div>
            )}
            
            <VectorVisualizer vA={vecA} vB={vecB} result={result} />

            <div className="p-4 border border-[var(--border-primary)] bg-[var(--accent-muted)] text-[10px] font-mono uppercase tracking-widest flex items-center gap-2 text-[var(--text-primary)]">
              <HelpCircle className="w-4 h-4 opacity-40" />
              <span>Angle in {settings.angleUnit === 'deg' ? 'degrees' : 'radians'}.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function VectorVisualizer({ vA, vB, result }: { vA: number[], vB: number[], result: any }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const centerX = width / 2;
    const centerY = height / 2;
    // Auto-scale based on vector magnitudes
    const maxVal = Math.max(
      ...vA.map(Math.abs), 
      ...vB.map(Math.abs), 
      ...(Array.isArray(result) ? result.map(Math.abs) : []),
      1
    );
    const scale = (Math.min(width, height) / 2 - 40) / maxVal;

    // Draw axes
    ctx.setLineDash([2, 5]);
    ctx.strokeStyle = '#14141430';
    ctx.lineWidth = 1;
    
    // X axis 
    ctx.beginPath();
    ctx.moveTo(centerX - 120, centerY + 60);
    ctx.lineTo(centerX + 120, centerY - 60);
    ctx.stroke();

    // Y axis 
    ctx.beginPath();
    ctx.moveTo(centerX - 120, centerY - 60);
    ctx.lineTo(centerX + 120, centerY + 60);
    ctx.stroke();

    // Z axis (vertical)
    ctx.beginPath();
    ctx.moveTo(centerX, centerY - 120);
    ctx.lineTo(centerX, centerY + 120);
    ctx.stroke();
    ctx.setLineDash([]);

    const project = (v: number[]) => {
      const [x, y, z] = v;
      // Simple 3D to 2D projection (Cabinet projection style)
      return {
        px: centerX + (y - x) * 0.7 * scale,
        py: centerY - z * scale + (x + y) * 0.4 * scale
      };
    };

    const drawVector = (v: number[], color: string, label: string) => {
      if (v.every(val => val === 0)) return;
      const { px, py } = project(v);
      
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(px, py);
      ctx.stroke();

      // Arrowhead
      const angle = Math.atan2(py - centerY, px - centerX);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - 8 * Math.cos(angle - Math.PI / 8), py - 8 * Math.sin(angle - Math.PI / 8));
      ctx.lineTo(px - 8 * Math.cos(angle + Math.PI / 8), py - 8 * Math.sin(angle + Math.PI / 8));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      // Label
      ctx.fillStyle = color;
      ctx.font = 'bold 10px Courier New';
      ctx.fillText(label, px + 5, py + 5);
    };

    drawVector(vA, '#141414', 'A');
    drawVector(vB, '#3b82f6', 'B');
    
    if (Array.isArray(result) && result.length === 3) {
      drawVector(result, '#ef4444', 'Result');
    }

  }, [vA, vB, result]);

  return (
    <div className="border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-6 h-[350px] flex flex-col items-center justify-center relative overflow-hidden">
       <div className="absolute top-4 left-4 flex items-center gap-2 text-[var(--text-primary)]">
          <Box className="w-3 h-3 opacity-40" />
          <span className="text-[9px] font-mono uppercase tracking-widest opacity-40">3D Space Visualization</span>
       </div>
       <canvas ref={canvasRef} width={400} height={350} className="w-full h-full" />
       <div className="absolute bottom-4 left-4 flex gap-4 text-[7px] font-mono uppercase tracking-tighter opacity-40 text-[var(--text-primary)]">
          <div className="flex items-center gap-1"><div className="w-2 h-px bg-[var(--text-primary)]" /> Vector A</div>
          <div className="flex items-center gap-1"><div className="w-2 h-px bg-[#3b82f6]" /> Vector B</div>
          <div className="flex items-center gap-1"><div className="w-2 h-px bg-[#ef4444]" /> Resultant</div>
       </div>
    </div>
  );
}
