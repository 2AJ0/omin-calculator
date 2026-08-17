import React, { useState, useRef, useEffect } from 'react';
import { Stage, Layer, Line, Rect, Circle, Group, Text } from 'react-konva';
import { 
  Zap, 
  Trash2, 
  RotateCw, 
  MousePointer2, 
  PenTool, 
  Play, 
  Square,
  Lightbulb,
  Battery as BatteryIcon,
  Minus,
  ToggleLeft,
  Download,
  X,
  Menu
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CircuitComponent, Wire, ComponentType, Point } from '../types/circuit';

const GRID_SIZE = 20;

const COMPONENT_METADATA: Record<ComponentType, { icon: any, label: string, defaultValue: number, unit: string }> = {
  RESISTOR: { icon: Minus, label: 'Resistor', defaultValue: 1000, unit: 'Ω' },
  BATTERY: { icon: BatteryIcon, label: 'Battery', defaultValue: 9, unit: 'V' },
  LED: { icon: Lightbulb, label: 'LED', defaultValue: 2, unit: 'V' },
  SWITCH: { icon: ToggleLeft, label: 'Switch', defaultValue: 0, unit: '' },
  CAPACITOR: { icon: Square, label: 'Capacitor', defaultValue: 100, unit: 'μF' },
  GROUND: { icon: Zap, label: 'Ground', defaultValue: 0, unit: '' },
};

export const CircuitEditor: React.FC = () => {
  const [components, setComponents] = useState<CircuitComponent[]>([]);
  const [wires, setWires] = useState<Wire[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tool, setTool] = useState<'select' | 'wire'>('select');
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentWire, setCurrentWire] = useState<number[]>([]);
  const [simulationActive, setSimulationActive] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth > 1024);
  const [canvasSize, setCanvasSize] = useState({ width: window.innerWidth, height: window.innerHeight });
  
  const stageRef = useRef<any>(null);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      setCanvasSize({
        width: window.innerWidth,
        height: window.innerHeight
      });
      if (window.innerWidth <= 1024) {
        setIsSidebarOpen(false);
      } else {
        setIsSidebarOpen(true);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const sidebarWidth = 256;
  const actualCanvasWidth = (isSidebarOpen && window.innerWidth > 1024) 
    ? canvasSize.width - sidebarWidth 
    : canvasSize.width;

  // Snap to grid
  const snap = (val: number) => Math.round(val / GRID_SIZE) * GRID_SIZE;

  const addComponent = (type: ComponentType) => {
    const newComp: CircuitComponent = {
      id: `comp-${Date.now()}`,
      type,
      x: snap(actualCanvasWidth / 2),
      y: snap(canvasSize.height / 2),
      rotation: 0,
      value: COMPONENT_METADATA[type].defaultValue,
      label: COMPONENT_METADATA[type].label,
      state: type === 'SWITCH' ? false : undefined,
    };
    setComponents([...components, newComp]);
    setSelectedId(newComp.id);
  };

  const handleMouseDown = (e: any) => {
    if (tool !== 'wire') return;
    
    const pos = e.target.getStage().getPointerPosition();
    setIsDrawing(true);
    setCurrentWire([snap(pos.x), snap(pos.y), snap(pos.x), snap(pos.y)]);
  };

  const handleMouseMove = (e: any) => {
    if (!isDrawing || tool !== 'wire') return;
    
    const pos = e.target.getStage().getPointerPosition();
    const startX = currentWire[0];
    const startY = currentWire[1];
    
    // Auto-correct to orthogonal (Manhattan)
    let endX = snap(pos.x);
    let endY = snap(pos.y);
    
    // If we want to force orthogonal drawing during movement:
    // if (Math.abs(endX - startX) > Math.abs(endY - startY)) {
    //   endY = startY;
    // } else {
    //   endX = startX;
    // }

    setCurrentWire([startX, startY, endX, endY]);
  };

  const handleMouseUp = () => {
    if (!isDrawing || tool !== 'wire') return;
    
    setIsDrawing(false);
    if (currentWire.length >= 4) {
      const [x1, y1, x2, y2] = currentWire;
      // Only add if it has length
      if (x1 !== x2 || y1 !== y2) {
        // Auto-correct to orthogonal: If diagonal, create two segments
        let finalPoints = [x1, y1, x2, y2];
        if (x1 !== x2 && y1 !== y2) {
          // Create an L-shape
          finalPoints = [x1, y1, x2, y1, x2, y2];
        }

        const newWire: Wire = {
          id: `wire-${Date.now()}`,
          points: finalPoints,
        };
        setWires([...wires, newWire]);
      }
    }
    setCurrentWire([]);
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    setComponents(components.filter(c => c.id !== selectedId));
    setWires(wires.filter(w => w.id !== selectedId));
    setSelectedId(null);
  };

  const rotateSelected = () => {
    if (!selectedId) return;
    setComponents(components.map(c => 
      c.id === selectedId ? { ...c, rotation: (c.rotation + 90) % 360 } : c
    ));
  };

  const toggleSwitch = (id: string) => {
    setComponents(components.map(c => 
      c.id === id ? { ...c, state: !c.state } : c
    ));
  };

  const exportCircuit = () => {
    const uri = stageRef.current.toDataURL();
    const link = document.createElement('a');
    link.download = 'circuit-diagram.png';
    link.href = uri;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Simple simulation logic: check if LED is connected to Battery
  const isLedGlowing = (ledId: string) => {
    if (!simulationActive) return false;
    // This is a very simplified check for the demo
    // In a real app, we'd use a nodal analysis solver
    const battery = components.find(c => c.type === 'BATTERY');
    const switches = components.filter(c => c.type === 'SWITCH');
    const allSwitchesClosed = switches.every(s => s.state);
    
    return !!battery && allSwitchesClosed;
  };

  return (
    <div className="flex h-screen bg-[#0f172a] text-white overflow-hidden font-sans relative">
      {/* Sidebar - Component Library */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ x: -256 }}
            animate={{ x: 0 }}
            exit={{ x: -256 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed lg:relative w-64 h-full bg-[#1e293b] border-r border-slate-700 p-4 flex flex-col gap-6 shadow-2xl z-50"
          >
            <div className="flex items-center justify-between px-2">
              <div className="flex items-center gap-2">
                <Zap className="text-yellow-400 w-6 h-6" />
                <h1 className="text-xl font-bold tracking-tight">CircuitDraw <span className="text-yellow-400">Pro</span></h1>
              </div>
              <button 
                onClick={() => setIsSidebarOpen(false)}
                className="lg:hidden p-2 hover:bg-slate-700 rounded-lg text-slate-400"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="space-y-4 overflow-y-auto flex-1 pr-1 custom-scrollbar">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest px-2">Components</p>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(COMPONENT_METADATA) as ComponentType[]).map((type) => {
                  const Meta = COMPONENT_METADATA[type];
                  return (
                    <button
                      key={type}
                      onClick={() => {
                        addComponent(type);
                        if (window.innerWidth <= 1024) setIsSidebarOpen(false);
                      }}
                      className="flex flex-col items-center justify-center p-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition-all group active:scale-95"
                    >
                      <Meta.icon className="w-6 h-6 mb-2 text-slate-300 group-hover:text-yellow-400 transition-colors" />
                      <span className="text-[10px] font-medium text-slate-400">{Meta.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 space-y-4">
                <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
                  <h3 className="text-xs font-bold text-slate-400 mb-2 uppercase tracking-widest">Properties</h3>
                  {selectedId ? (
                    <div className="space-y-3">
                      {components.find(c => c.id === selectedId) && (
                        <>
                          <div>
                            <label className="text-[10px] text-slate-500 block mb-1">Value ({COMPONENT_METADATA[components.find(c => c.id === selectedId)!.type].unit})</label>
                            <input 
                              type="number" 
                              value={components.find(c => c.id === selectedId)?.value}
                              onChange={(e) => setComponents(components.map(c => c.id === selectedId ? { ...c, value: Number(e.target.value) } : c))}
                              className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-2 text-sm focus:outline-none focus:border-yellow-400"
                            />
                          </div>
                          <div className="flex gap-2">
                            <button onClick={rotateSelected} className="flex-1 p-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors flex items-center justify-center gap-2 text-xs font-bold">
                              <RotateCw size={14} /> Rotate
                            </button>
                            <button onClick={deleteSelected} className="p-2 bg-red-900/30 hover:bg-red-900/50 text-red-400 rounded-lg transition-colors">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-500 italic">Select a component to edit properties</p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-auto pt-4 border-t border-slate-700 text-[10px] text-slate-500 text-center">
              v1.1 Mobile Optimized
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Canvas Area */}
      <div className="flex-1 relative flex flex-col min-w-0">
        {/* Mobile Menu Toggle */}
        {!isSidebarOpen && (
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="absolute top-4 left-4 p-3 bg-[#1e293b]/90 backdrop-blur-md border border-slate-700 rounded-xl text-yellow-400 shadow-xl z-30 lg:hidden active:scale-95"
          >
            <Zap size={20} />
          </button>
        )}

        {/* Toolbar */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-[#1e293b]/90 backdrop-blur-md border border-slate-700 p-1.5 rounded-2xl flex items-center gap-1 sm:gap-2 shadow-2xl z-20">
          <button 
            onClick={() => setTool('select')}
            className={`p-2 sm:p-2.5 rounded-xl transition-all ${tool === 'select' ? 'bg-yellow-400 text-slate-900 shadow-lg' : 'hover:bg-slate-700 text-slate-400'}`}
            title="Select Tool"
          >
            <MousePointer2 size={18} className="sm:w-5 sm:h-5" />
          </button>
          <button 
            onClick={() => setTool('wire')}
            className={`p-2 sm:p-2.5 rounded-xl transition-all ${tool === 'wire' ? 'bg-yellow-400 text-slate-900 shadow-lg' : 'hover:bg-slate-700 text-slate-400'}`}
            title="Wire Tool"
          >
            <PenTool size={18} className="sm:w-5 sm:h-5" />
          </button>
          <div className="w-[1px] h-6 bg-slate-700 mx-0.5 sm:mx-1" />
          <button 
            onClick={() => setSimulationActive(!simulationActive)}
            className={`p-2 sm:p-2.5 rounded-xl transition-all flex items-center gap-1 sm:gap-2 ${simulationActive ? 'bg-green-500 text-white shadow-lg' : 'hover:bg-slate-700 text-slate-400'}`}
            title={simulationActive ? "Stop Simulation" : "Start Simulation"}
          >
            {simulationActive ? <Square size={18} className="sm:w-5 sm:h-5" fill="currentColor" /> : <Play size={18} className="sm:w-5 sm:h-5" fill="currentColor" />}
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider pr-1 hidden xs:inline">{simulationActive ? 'Stop' : 'Simulate'}</span>
          </button>
          <div className="w-[1px] h-6 bg-slate-700 mx-0.5 sm:mx-1" />
          <button 
            onClick={exportCircuit}
            className="p-2 sm:p-2.5 rounded-xl hover:bg-slate-700 text-slate-400 transition-all"
            title="Export Image"
          >
            <Download size={18} className="sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Canvas */}
        <div className="flex-1 bg-[#0f172a] cursor-crosshair touch-none">
          <Stage
            width={actualCanvasWidth}
            height={canvasSize.height - 40} // Subtract status bar height
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onTouchStart={handleMouseDown}
            onTouchMove={handleMouseMove}
            onTouchEnd={handleMouseUp}
            ref={stageRef}
          >
            <Layer>
              {/* Grid Lines */}
              {Array.from({ length: Math.ceil(window.innerWidth / GRID_SIZE) }).map((_, i) => (
                <Line
                  key={`v-${i}`}
                  points={[i * GRID_SIZE, 0, i * GRID_SIZE, window.innerHeight]}
                  stroke="#1e293b"
                  strokeWidth={1}
                  listening={false}
                />
              ))}
              {Array.from({ length: Math.ceil(window.innerHeight / GRID_SIZE) }).map((_, i) => (
                <Line
                  key={`h-${i}`}
                  points={[0, i * GRID_SIZE, window.innerWidth, i * GRID_SIZE]}
                  stroke="#1e293b"
                  strokeWidth={1}
                  listening={false}
                />
              ))}

              {/* Wires */}
              {wires.map((wire) => (
                <Line
                  key={wire.id}
                  points={wire.points}
                  stroke={simulationActive ? "#4ade80" : "#94a3b8"}
                  strokeWidth={3}
                  lineCap="round"
                  lineJoin="round"
                  onClick={() => setSelectedId(wire.id)}
                  shadowBlur={selectedId === wire.id ? 10 : 0}
                  shadowColor="#fbbf24"
                />
              ))}

              {/* Current Wire being drawn */}
              {isDrawing && (
                <Line
                  points={currentWire}
                  stroke="#fbbf24"
                  strokeWidth={2}
                  dash={[5, 5]}
                />
              )}

              {/* Components */}
              {components.map((comp) => (
                <Group
                  key={comp.id}
                  x={comp.x}
                  y={comp.y}
                  rotation={comp.rotation}
                  draggable={tool === 'select'}
                  onDragEnd={(e) => {
                    setComponents(components.map(c => 
                      c.id === comp.id ? { ...c, x: snap(e.target.x()), y: snap(e.target.y()) } : c
                    ));
                  }}
                  onClick={() => setSelectedId(comp.id)}
                >
                  {/* Selection Highlight */}
                  {selectedId === comp.id && (
                    <Rect
                      x={-35}
                      y={-35}
                      width={70}
                      height={70}
                      stroke="#fbbf24"
                      strokeWidth={2}
                      dash={[4, 4]}
                      cornerRadius={8}
                    />
                  )}

                  {/* Component Visuals */}
                  {comp.type === 'RESISTOR' && (
                    <Group>
                      <Line points={[-30, 0, -15, 0]} stroke="#94a3b8" strokeWidth={2} />
                      <Rect x={-15} y={-8} width={30} height={16} fill="#334155" stroke="#94a3b8" strokeWidth={2} cornerRadius={2} />
                      <Line points={[15, 0, 30, 0]} stroke="#94a3b8" strokeWidth={2} />
                      {/* Color bands */}
                      <Rect x={-10} y={-8} width={4} height={16} fill="#8b4513" />
                      <Rect x={-2} y={-8} width={4} height={16} fill="#000" />
                      <Rect x={6} y={-8} width={4} height={16} fill="#ff0000" />
                    </Group>
                  )}

                  {comp.type === 'BATTERY' && (
                    <Group>
                      <Line points={[-30, 0, -5, 0]} stroke="#94a3b8" strokeWidth={2} />
                      <Line points={[-5, -15, -5, 15]} stroke="#94a3b8" strokeWidth={4} />
                      <Line points={[5, -8, 5, 8]} stroke="#94a3b8" strokeWidth={2} />
                      <Line points={[5, 0, 30, 0]} stroke="#94a3b8" strokeWidth={2} />
                      <Text text="+" x={10} y={-20} fill="#94a3b8" fontSize={14} />
                    </Group>
                  )}

                  {comp.type === 'LED' && (
                    <Group>
                      <Line points={[-30, 0, -10, 0]} stroke="#94a3b8" strokeWidth={2} />
                      <Circle 
                        radius={12} 
                        fill={isLedGlowing(comp.id) ? "#facc15" : "#334155"} 
                        stroke="#94a3b8" 
                        strokeWidth={2} 
                        shadowBlur={isLedGlowing(comp.id) ? 20 : 0}
                        shadowColor="#facc15"
                      />
                      <Line points={[10, 0, 30, 0]} stroke="#94a3b8" strokeWidth={2} />
                      <Line points={[-5, -6, 5, 0, -5, 6]} stroke="#94a3b8" strokeWidth={2} closed fill="#94a3b8" />
                    </Group>
                  )}

                  {comp.type === 'SWITCH' && (
                    <Group onClick={() => toggleSwitch(comp.id)}>
                      <Line points={[-30, 0, -10, 0]} stroke="#94a3b8" strokeWidth={2} />
                      <Line 
                        points={[-10, 0, 10, comp.state ? 0 : -15]} 
                        stroke="#94a3b8" 
                        strokeWidth={3} 
                        lineCap="round"
                      />
                      <Line points={[10, 0, 30, 0]} stroke="#94a3b8" strokeWidth={2} />
                      <Circle x={-10} y={0} radius={3} fill="#94a3b8" />
                      <Circle x={10} y={0} radius={3} fill="#94a3b8" />
                    </Group>
                  )}

                  {comp.type === 'CAPACITOR' && (
                    <Group>
                      <Line points={[-30, 0, -5, 0]} stroke="#94a3b8" strokeWidth={2} />
                      <Line points={[-5, -12, -5, 12]} stroke="#94a3b8" strokeWidth={3} />
                      <Line points={[5, -12, 5, 12]} stroke="#94a3b8" strokeWidth={3} />
                      <Line points={[5, 0, 30, 0]} stroke="#94a3b8" strokeWidth={2} />
                    </Group>
                  )}

                  {comp.type === 'GROUND' && (
                    <Group>
                      <Line points={[0, -20, 0, 0]} stroke="#94a3b8" strokeWidth={2} />
                      <Line points={[-15, 0, 15, 0]} stroke="#94a3b8" strokeWidth={3} />
                      <Line points={[-10, 6, 10, 6]} stroke="#94a3b8" strokeWidth={2} />
                      <Line points={[-5, 12, 5, 12]} stroke="#94a3b8" strokeWidth={1} />
                    </Group>
                  )}

                  {/* Label */}
                  <Text
                    text={`${comp.label}\n${comp.value}${COMPONENT_METADATA[comp.type].unit}`}
                    y={25}
                    x={-30}
                    width={60}
                    align="center"
                    fill="#64748b"
                    fontSize={10}
                    fontStyle="bold"
                  />
                </Group>
              ))}
            </Layer>
          </Stage>
        </div>

        {/* Status Bar */}
        <div className="h-10 bg-[#1e293b] border-t border-slate-700 px-4 flex items-center justify-between text-[10px] font-medium text-slate-500 uppercase tracking-widest">
          <div className="flex gap-4">
            <span>Components: {components.length}</span>
            <span>Wires: {wires.length}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${simulationActive ? 'bg-green-500 animate-pulse' : 'bg-slate-600'}`} />
            <span>Simulation: {simulationActive ? 'Running' : 'Idle'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
