import { useState, useEffect } from 'react';
import { Plus, Trash2, Zap, Layout, Pencil } from 'lucide-react';
import CircuitDrawer from './CircuitDrawer';
import { haptic } from '../../lib/utils';

interface Component {
  id: string;
  type: 'resistor' | 'voltage' | 'current';
  value: number;
  connection: 'series' | 'parallel';
}

export default function CircuitCalc() {
  const [viewMode, setViewMode] = useState<'form' | 'draw'>('form');
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const checkDesktop = () => setIsDesktop(window.innerWidth >= 768);
    checkDesktop();
    window.addEventListener('resize', checkDesktop);
    return () => window.removeEventListener('resize', checkDesktop);
  }, []);

  const [components, setComponents] = useState<Component[]>([
    { id: '1', type: 'resistor', value: 10, connection: 'series' }
  ]);
  const [sourceVoltage, setSourceVoltage] = useState(12);

  const addComponent = () => {
    setComponents([...components, { 
      id: Math.random().toString(36).substr(2, 9), 
      type: 'resistor', 
      value: 10, 
      connection: 'series' 
    }]);
  };

  const removeComponent = (id: string) => {
    setComponents(components.filter(c => c.id !== id));
  };

  const updateComponent = (id: string, field: keyof Component, val: any) => {
    setComponents(components.map(c => c.id === id ? { ...c, [field]: val } : c));
  };

  const calculate = () => {
    let req = 0;
    const series = components.filter(c => c.connection === 'series');
    const parallel = components.filter(c => c.connection === 'parallel');

    // Simple calculation: sum of series + reciprocal sum of parallel
    req += series.reduce((acc, c) => acc + c.value, 0);
    if (parallel.length > 0) {
      const pSum = parallel.reduce((acc, c) => acc + (1 / c.value), 0);
      req += 1 / pSum;
    }

    const totalCurrent = sourceVoltage / req;
    return { req, totalCurrent };
  };

  const { req, totalCurrent } = calculate();

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h3 className="font-serif italic text-2xl">Circuit Analysis</h3>
        
        {isDesktop && (
          <div className="flex bg-[#141414]/5 p-1 border border-[#141414]">
            <button 
              onClick={() => {
                haptic('light');
                setViewMode('form');
              }}
              className={`flex items-center gap-2 px-4 py-2 text-[10px] font-mono uppercase tracking-widest transition-colors ${viewMode === 'form' ? 'bg-[#141414] text-[#E4E3E0]' : 'hover:bg-[#141414]/5'}`}
            >
              <Layout className="w-3 h-3" /> Designer
            </button>
            <button 
              onClick={() => {
                haptic('light');
                setViewMode('draw');
              }}
              className={`flex items-center gap-2 px-4 py-2 text-[10px] font-mono uppercase tracking-widest transition-colors ${viewMode === 'draw' ? 'bg-[#141414] text-[#E4E3E0]' : 'hover:bg-[#141414]/5'}`}
            >
              <Pencil className="w-3 h-3" /> Draw
            </button>
          </div>
        )}
      </div>

      {viewMode === 'draw' && isDesktop ? (
        <CircuitDrawer />
      ) : (
        <>
          <div className="border border-[#141414] p-6 bg-white space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="font-serif italic text-xl">Component List</h3>
              <button 
                onClick={() => {
                  haptic('medium');
                  addComponent();
                }} 
                className="flex items-center gap-2 px-4 py-2 bg-[#141414] text-[#E4E3E0] text-[10px] font-mono uppercase tracking-widest"
              >
                <Plus className="w-3 h-3" /> Add Component
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">Source Voltage (V)</label>
              <input 
                type="number" 
                value={sourceVoltage}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  // Reasonable range: 0V to 1000V
                  setSourceVoltage(Math.max(0, Math.min(1000, val)));
                }}
                className="w-full text-2xl font-mono bg-transparent border-b border-[#141414]/10 focus:border-[#141414] focus:ring-0 p-0"
              />
            </div>

            <div className="space-y-4">
              {components.map((comp) => (
                <div key={comp.id} className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 border border-[#141414]/10 bg-[#141414]/5 relative">
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
                    <div className="space-y-1">
                      <label className="text-[8px] font-mono uppercase opacity-40">Type</label>
                      <select 
                        value={comp.type}
                        onChange={(e) => updateComponent(comp.id, 'type', e.target.value)}
                        className="w-full bg-transparent border-none p-0 font-mono text-xs focus:ring-0"
                      >
                        <option value="resistor">Resistor (Ω)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[8px] font-mono uppercase opacity-40">Value</label>
                      <input 
                        type="number"
                        value={comp.value}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          // Reasonable range for resistor: 0.01 Ohms to 10M Ohms
                          const validated = Math.max(0.01, Math.min(10000000, val));
                          updateComponent(comp.id, 'value', validated);
                        }}
                        className="w-full bg-transparent border-none p-0 font-mono text-xs focus:ring-0"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[8px] font-mono uppercase opacity-40">Connection</label>
                      <select 
                        value={comp.connection}
                        onChange={(e) => updateComponent(comp.id, 'connection', e.target.value)}
                        className="w-full bg-transparent border-none p-0 font-mono text-xs focus:ring-0"
                      >
                        <option value="series">Series</option>
                        <option value="parallel">Parallel</option>
                      </select>
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                      haptic('light');
                      removeComponent(comp.id);
                    }} 
                    className="absolute top-2 right-2 sm:static p-2 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="border border-[#141414] p-4 md:p-6 bg-[#141414]/5">
              <div className="text-[10px] font-mono uppercase tracking-widest opacity-40 mb-2">Equivalent Resistance</div>
              <div className="text-2xl md:text-3xl font-mono">{req.toFixed(2)} Ω</div>
            </div>
            <div className="border border-[#141414] p-4 md:p-6 bg-[#141414]/5">
              <div className="text-[10px] font-mono uppercase tracking-widest opacity-40 mb-2">Total Current</div>
              <div className="text-2xl md:text-3xl font-mono">{totalCurrent.toFixed(4)} A</div>
            </div>
          </div>

          <div className="p-6 border border-[#141414] bg-[#141414] text-[#E4E3E0]">
            <div className="flex items-center gap-2 mb-4">
              <Zap className="w-4 h-4 text-yellow-400" />
              <h4 className="font-serif italic text-lg">Power Analysis</h4>
            </div>
            <div className="text-xs font-mono uppercase tracking-widest space-y-2 opacity-80">
              <div className="flex justify-between">
                <span>Total Power (P = V * I)</span>
                <span>{(sourceVoltage * totalCurrent).toFixed(2)} W</span>
              </div>
              <div className="flex justify-between">
                <span>Energy (1h)</span>
                <span>{(sourceVoltage * totalCurrent / 1000).toFixed(4)} kWh</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

