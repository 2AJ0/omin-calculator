import React, { useState, useEffect, useMemo } from 'react';
import { Save, Plus, Trash2, Calculator, List, Edit2, Play, Eraser, Loader2, Camera, Ruler } from 'lucide-react';
import { haptic } from '../../lib/utils';
import * as math from 'mathjs';
import { getStepByStepSolution } from '../../services/gemini';
import { motion, AnimatePresence } from 'motion/react';
import UnitsModal from '../UnitsModal';

interface SavedFormula {
  id: string;
  name: string;
  expression: string;
  variables: string[];
}

interface CustomFormulaSolverProps {
  initialFormula?: string;
  onScan?: () => void;
}

export default function CustomFormulaSolver({ initialFormula = '', onScan }: CustomFormulaSolverProps) {
  const [formulas, setFormulas] = useState<SavedFormula[]>([]);
  const [currentFormula, setCurrentFormula] = useState<string>(initialFormula);
  const [formulaName, setFormulaName] = useState<string>('');
  const [activeFormula, setActiveFormula] = useState<SavedFormula | null>(null);
  const [variableValues, setVariableValues] = useState<Record<string, string>>({});
  const [solvingFor, setSolvingFor] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isUnitsModalOpen, setIsUnitsModalOpen] = useState(false);
  const [targetVariable, setTargetVariable] = useState<string | null>(null);

  useEffect(() => {
    if (initialFormula) {
      setCurrentFormula(initialFormula);
    }
  }, [initialFormula]);

  useEffect(() => {
    const saved = localStorage.getItem('custom_formulas');
    if (saved) {
      try {
        setFormulas(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to load formulas', e);
      }
    }
  }, []);

  const saveToLocalStorage = (updated: SavedFormula[]) => {
    localStorage.setItem('custom_formulas', JSON.stringify(updated));
  };

  const detectedVariables = useMemo(() => {
    if (!currentFormula) return [];
    try {
      const node = math.parse(currentFormula);
      const symbols = new Set<string>();
      node.traverse((n: any) => {
        if (n.isSymbolNode && !math[n.name as keyof typeof math]) {
          symbols.add(n.name);
        }
      });
      return Array.from(symbols);
    } catch (e) {
      return [];
    }
  }, [currentFormula]);

  const handleSave = () => {
    if (!currentFormula || detectedVariables.length === 0) {
      setError('Please enter a valid formula with variables (e.g., A = pi * r^2)');
      return;
    }
    haptic('medium');
    const newFormula: SavedFormula = {
      id: Date.now().toString(),
      name: formulaName || 'Untitled Formula',
      expression: currentFormula,
      variables: detectedVariables,
    };
    const updated = [newFormula, ...formulas];
    setFormulas(updated);
    saveToLocalStorage(updated);
    
    // Clear inputs
    setCurrentFormula('');
    setFormulaName('');
    setError(null);
  };

  const handleDelete = (id: string) => {
    haptic('light');
    const updated = formulas.filter(f => f.id !== id);
    setFormulas(updated);
    saveToLocalStorage(updated);
    if (activeFormula?.id === id) {
      setActiveFormula(null);
      setVariableValues({});
      setResult(null);
    }
  };

  const startSolving = (formula: SavedFormula) => {
    haptic('medium');
    setActiveFormula(formula);
    const initialVals: Record<string, string> = {};
    formula.variables.forEach(v => initialVals[v] = '');
    setVariableValues(initialVals);
    setSolvingFor(formula.variables[0] || null);
    setResult(null);
    setError(null);
  };

  const handleCalculate = async () => {
    if (!activeFormula || !solvingFor) return;
    haptic('medium');
    setIsLoading(true);
    setError(null);

    try {
      // Collect values for all except the one being solved for
      const context: Record<string, any> = {};
      const missingKeys: string[] = [];
      
      activeFormula.variables.forEach(v => {
        if (v === solvingFor) return;
        const val = variableValues[v];
        if (val === '') {
          missingKeys.push(v);
        } else {
          context[v] = math.evaluate(val);
        }
      });

      if (missingKeys.length > 0) {
        // More than one unknown, or user didn't fill prerequisites.
        // We'll use Gemini to solve the algebraic equation.
        const knowns = Object.entries(variableValues)
          .filter(([k, v]) => v !== '' && k !== solvingFor)
          .map(([k, v]) => `${k} = ${v}`)
          .join(', ');
        
        const prompt = `Solve the formula "${activeFormula.expression}" for ${solvingFor} given that ${knowns}. 
          If too many variables are unknown, explain which ones are needed. 
          Respond with JUST the final numeric value if possible, otherwise a step-by-step resolution.`;
        
        const sol = await getStepByStepSolution(prompt, 'solve');
        setResult(sol);
      } else {
        // Only one unknown (solvingFor). Check if we can solve it simply.
        // If the formula is LHS = RHS and solvingFor is LHS.
        const parts = activeFormula.expression.split('=');
        if (parts.length === 2) {
          const lhs = parts[0].trim();
          const rhs = parts[1].trim();
          
          if (lhs === solvingFor) {
            const val = math.evaluate(rhs, context);
            setResult(val.toString());
            setIsLoading(false);
            return;
          }
        }

        // Generic solve using Gemini for reliability in algebra
        const knowns = Object.entries(context).map(([k, v]) => `${k}=${v}`).join(', ');
        const sol = await getStepByStepSolution(`Given ${activeFormula.expression} and ${knowns}, find ${solvingFor}. Return steps and final value.`, 'solve');
        setResult(sol);
      }
    } catch (e: any) {
      if (e.message && (e.message.includes('Unexpected end of expression') || e.message.includes('char'))) {
        setError('Incomplete expression or syntax error.');
      } else {
        setError('Calculation failed. Check your values or formula structure.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div className="space-y-2">
          <h2 className="font-serif italic text-3xl">Custom Formulas</h2>
          <p className="text-[10px] font-mono uppercase tracking-widest opacity-40">Create, save and solve your own mathematical models</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Creator Section */}
        <div className="space-y-6">
          <div className="border border-[#141414] bg-white p-6 md:p-8 space-y-6">
            <div className="flex justify-between items-center border-b border-[#141414]/10 pb-4">
              <h3 className="text-xs font-mono uppercase tracking-widest">Define New Formula</h3>
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => {
                    haptic('medium');
                    setTargetVariable(null);
                    setIsUnitsModalOpen(true);
                  }}
                  className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest opacity-40 hover:opacity-100 transition-opacity"
                >
                  <Ruler className="w-3 h-3" />
                  Units
                </button>
                {onScan && (
                  <button 
                    onClick={() => {
                      haptic('medium');
                      onScan();
                    }}
                    className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest opacity-40 hover:opacity-100 transition-opacity"
                  >
                    <Camera className="w-3 h-3" />
                    Scan
                  </button>
                )}
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[8px] font-mono uppercase opacity-40 italic">Formula Name (e.g. Kinetic Energy)</label>
                <input 
                  type="text" 
                  value={formulaName}
                  onChange={(e) => setFormulaName(e.target.value)}
                  className="w-full bg-transparent border-b border-[#141414] py-2 font-serif italic text-xl focus:ring-0 placeholder:opacity-20"
                  placeholder="Untitled Formula"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[8px] font-mono uppercase opacity-40 italic">Equation (e.g. K = 0.5 * m * v^2)</label>
                <input 
                  type="text" 
                  value={currentFormula}
                  onChange={(e) => setCurrentFormula(e.target.value)}
                  className="w-full bg-transparent border-b border-[#141414] py-4 font-mono text-lg focus:ring-0 placeholder:opacity-20"
                  placeholder="Enter formula..."
                />
              </div>

              {detectedVariables.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  <span className="text-[8px] font-mono uppercase opacity-40">Variables:</span>
                  {detectedVariables.map(v => (
                    <span key={v} className="px-2 py-1 bg-[#141414]/5 text-[9px] font-mono">{v}</span>
                  ))}
                </div>
              )}

              {error && <p className="text-[9px] text-red-500 font-mono uppercase">{error}</p>}

              <button 
                onClick={handleSave}
                className="w-full py-4 bg-[#141414] text-white font-mono uppercase tracking-widest text-[10px] flex items-center justify-center gap-3 hover:bg-black transition-colors"
              >
                <Save className="w-4 h-4" /> Save Formula
              </button>
            </div>
          </div>

          {/* Saved List */}
          <div className="border border-[#141414] bg-white p-6 space-y-4">
            <h3 className="text-xs font-mono uppercase tracking-widest border-b border-[#141414]/10 pb-4">Saved Collection</h3>
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {formulas.length === 0 ? (
                <p className="text-[10px] opacity-40 italic text-center py-8">Your saved formulas will appear here.</p>
              ) : (
                formulas.map(f => (
                  <div 
                    key={f.id} 
                    className={`flex items-center justify-between p-3 border ${activeFormula?.id === f.id ? 'border-[#141414] bg-[#141414]/5' : 'border-transparent hover:border-[#141414]/10'} group transition-all`}
                  >
                    <div 
                      className="flex-1 cursor-pointer"
                      onClick={() => startSolving(f)}
                    >
                      <h4 className="font-serif italic text-sm">{f.name}</h4>
                      <code className="text-[10px] opacity-60">{f.expression}</code>
                    </div>
                    <div className="flex items-center gap-2">
                       <button onClick={() => startSolving(f)} className="p-2 hover:bg-[#141414]/10 transition-colors">
                        <Play className="w-3 h-3" />
                       </button>
                       <button onClick={() => handleDelete(f.id)} className="p-2 hover:bg-red-50 text-red-500 opacity-0 group-hover:opacity-100 transition-all">
                        <Trash2 className="w-3 h-3" />
                       </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Solver Section */}
        <div className="space-y-6">
          <AnimatePresence mode="wait">
            {!activeFormula ? (
              <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full border border-[#141414] border-dashed flex flex-col items-center justify-center p-12 text-center space-y-4 rounded-xl"
              >
                <Calculator className="w-12 h-12 opacity-10" />
                <div className="space-y-2">
                  <h4 className="font-serif italic text-xl opacity-40">Select a formula to solve</h4>
                  <p className="text-[10px] font-mono uppercase tracking-widest opacity-40">Choose from your collection or create one</p>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                initial={{ opacity: 0, x: 20 }} 
                animate={{ opacity: 1, x: 0 }}
                className="border border-[#141414] bg-white p-6 md:p-8 space-y-8 min-h-full"
              >
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <h3 className="font-serif italic text-2xl">{activeFormula.name}</h3>
                    <code className="text-xs py-1 px-2 bg-[#141414]/5 font-mono">{activeFormula.expression}</code>
                  </div>
                  <button onClick={() => setActiveFormula(null)} className="p-2 hover:bg-[#141414]/5"><Eraser className="w-4 h-4" /></button>
                </div>

                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4">
                    {activeFormula.variables.map(v => (
                      <div key={v} className="flex items-center gap-4">
                        <div className="w-12 h-12 flex items-center justify-center bg-[#141414] text-white font-mono text-sm shrink-0">
                          {v}
                        </div>
                        <div className="flex-1 relative flex items-center gap-2">
                          <input 
                            type="text" 
                            disabled={solvingFor === v}
                            value={solvingFor === v ? '' : variableValues[v]}
                            placeholder={solvingFor === v ? 'Solving for...' : 'Enter value...'}
                            onChange={(e) => setVariableValues({...variableValues, [v]: e.target.value})}
                            className={`w-full bg-transparent border-b border-[#141414] p-3 font-mono text-sm focus:ring-0 ${solvingFor === v ? 'opacity-20 cursor-not-allowed' : ''}`}
                          />
                          {solvingFor !== v && (
                            <button 
                              onClick={() => {
                                haptic('light');
                                setIsUnitsModalOpen(true);
                                // We need a way to target which variable to append to
                                setTargetVariable(v);
                              }}
                              className="p-2 opacity-20 hover:opacity-100 transition-opacity"
                            >
                              <Ruler className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        <button 
                          onClick={() => setSolvingFor(v)}
                          className={`px-3 py-1 text-[9px] font-mono uppercase tracking-widest border transition-all ${solvingFor === v ? 'bg-[#141414] text-white border-[#141414]' : 'border-[#141414]/20 hover:border-[#141414]'}`}
                        >
                          Target
                        </button>
                      </div>
                    ))}
                  </div>

                  <button 
                    onClick={handleCalculate}
                    disabled={isLoading}
                    className="w-full py-4 bg-[#141414] text-white font-mono uppercase tracking-widest text-[10px] flex items-center justify-center gap-3 hover:bg-black transition-colors disabled:opacity-50"
                  >
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                    {isLoading ? 'Solving...' : `Solve for ${solvingFor}`}
                  </button>

                  <AnimatePresence>
                    {result && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-6 bg-[#141414] text-[#E4E3E0] rounded-sm space-y-4 shadow-xl"
                      >
                        <div className="flex justify-between items-center border-b border-white/10 pb-2">
                           <span className="text-[10px] font-mono uppercase tracking-widest opacity-60">Result: {solvingFor}</span>
                           <button onClick={() => setResult(null)} className="opacity-40 hover:opacity-100 text-[10px] font-mono">CLEAR</button>
                        </div>
                        <div className="font-mono text-lg whitespace-pre-wrap leading-relaxed prose prose-invert prose-sm max-w-none">
                          {result}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <UnitsModal 
        isOpen={isUnitsModalOpen} 
        onClose={() => {
          setIsUnitsModalOpen(false);
          setTargetVariable(null);
        }}
        onSelect={(val) => {
          if (targetVariable) {
            setVariableValues(prev => ({
              ...prev,
              [targetVariable]: (prev[targetVariable] || '') + val
            }));
          } else {
            setCurrentFormula(prev => prev + val);
          }
        }}
      />
    </div>
  );
}
