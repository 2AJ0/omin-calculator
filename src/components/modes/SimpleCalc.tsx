import { useState, useEffect, useMemo } from 'react';
import * as math from 'mathjs';
import { Camera, HelpCircle, Delete, RotateCcw, Box, Hash, Save, Ruler } from 'lucide-react';
import ConstantsModal from '../ConstantsModal';
import UnitsModal from '../UnitsModal';
import { haptic, cn } from '../../lib/utils';
import { useSettings } from '../../context/SettingsContext';
import { saveToHistory } from '../../lib/history';

interface SimpleCalcProps {
  initialValue?: string;
  onSolve: (eq: string, op: string) => void;
  onScan?: () => void;
  onSaveFormula?: (formula: string) => void;
}

export default function SimpleCalc({ initialValue = '', onSolve, onScan, onSaveFormula }: SimpleCalcProps) {
  const { settings } = useSettings();
  const [input, setInput] = useState(initialValue);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [complexData, setComplexData] = useState<{polar: string, rect: string} | null>(null);
  const [isConstantsModalOpen, setIsConstantsModalOpen] = useState(false);
  const [isUnitsModalOpen, setIsUnitsModalOpen] = useState(false);

  // Auto-replace mathematical keywords as the user types
  useEffect(() => {
    const replacements = [
      { pattern: /sin(?!\()/g, replacement: 'sin(' },
      { pattern: /cos(?!\()/g, replacement: 'cos(' },
      { pattern: /tan(?!\()/g, replacement: 'tan(' },
      { pattern: /log(?!\(|10)/g, replacement: 'log10(' },
      { pattern: /sqrt(?!\()/g, replacement: 'sqrt(' },
      { pattern: /pi/g, replacement: 'π' },
      { pattern: /phi/g, replacement: 'φ' },
    ];

    let newInput = input;
    let changed = false;

    replacements.forEach(({ pattern, replacement }) => {
      if (pattern.test(newInput)) {
        newInput = newInput.replace(pattern, replacement);
        changed = true;
      }
    });

    if (changed) {
      setInput(newInput);
    }
  }, [input]);

  // Custom math instance that respects angle unit
  const mathInstance = useMemo(() => {
    const instance = math.create(math.all);
    if (settings.angleUnit === 'deg') {
      const toRad = (x: number) => x * (Math.PI / 180);
      const toDeg = (x: number) => x * (180 / Math.PI);
      
      instance.import({
        sin: (x: number) => Math.sin(toRad(x)),
        cos: (x: number) => Math.cos(toRad(x)),
        tan: (x: number) => Math.tan(toRad(x)),
        asin: (x: number) => toDeg(Math.asin(x)),
        acos: (x: number) => toDeg(Math.acos(x)),
        atan: (x: number) => toDeg(Math.atan(x)),
        atan2: (y: number, x: number) => toDeg(Math.atan2(y, x)),
      }, { override: true });
    }
    return instance;
  }, [settings.angleUnit]);

  useEffect(() => {
    if (initialValue) setInput(initialValue);
  }, [initialValue]);

  const balanceParentheses = (expr: string) => {
    const openCount = (expr.match(/\(/g) || []).length;
    const closeCount = (expr.match(/\)/g) || []).length;
    const diff = openCount - closeCount;
    let balanced = expr;
    if (diff > 0) {
      balanced += ')'.repeat(diff);
    }
    // Remove trailing operators that would cause mathjs to fail
    balanced = balanced.trim().replace(/[+\-*/^%]+$/, '');
    return balanced;
  };

  const calculate = () => {
    try {
      if (!input.trim()) {
        setResult(null);
        setError(null);
        return;
      }

      if (input.length > 500) {
        setError('Expression too long');
        setResult(null);
        return;
      }

      let expr = input;
      // Map symbols to internal mathjs names
      expr = expr.replace(/π/g, 'pi');
      expr = expr.replace(/φ/g, 'phi');
      expr = expr.replace(/pow\(/g, '^(');
      expr = balanceParentheses(expr);
      
      if (!expr.trim()) {
        setResult(null);
        setError(null);
        return;
      }

      const res = mathInstance.evaluate(expr);
      // Use math.format to handle floating point precision issues (like sin(pi) approx 0)
      let formatted: string;
      if (res && res.isComplex) {
        formatted = math.format(res, { precision: 14 });
        const polar = res.toPolar();
        let phi = polar.phi;
        let unit = 'rad';
        if (settings.angleUnit === 'deg') {
           phi = phi * (180 / Math.PI);
           unit = '°';
        }
        const r = math.format(polar.r, { precision: 6 });
        const phiStr = math.format(phi, { precision: 6 });
        setComplexData({ polar: `${r} ∠ ${phiStr}${unit}`, rect: formatted });
      } else {
        formatted = math.format(res, { precision: 14 });
        setComplexData(null);
      }
      setResult(formatted);
      setError(null);
      
      saveToHistory({
        type: 'simple',
        title: expr,
        content: input,
        solution: formatted
      });
    } catch (err: any) {
      if (err.message && (err.message.includes('Unexpected end of expression') || err.message.includes('prematurely'))) {
        setError('Incomplete expression');
      } else {
        setError('Invalid expression');
      }
      setResult(null);
    }
  };

  const handleKey = (key: string, isScientific: boolean = false) => {
    haptic(key === '=' ? 'medium' : 'light');
    if (key === '=') {
      calculate();
    } else if (key === 'lim' || key === 'Σ') {
      haptic('medium');
      onSolve('', key === 'lim' ? 'limit' : 'summation');
    } else if (key === 'AC') {
      setInput('');
      setResult(null);
      setError(null);
      setComplexData(null);
    } else if (key === 'C') {
      const keywords = ['sin(', 'cos(', 'tan(', 'log10(', 'sqrt(', '^', 'π', 'e'];
      let deleted = false;
      for (const kw of keywords) {
        if (input.endsWith(kw)) {
          setInput(prev => prev.slice(0, -kw.length));
          deleted = true;
          break;
        }
      }
      if (!deleted) {
        setInput(prev => prev.slice(0, -1));
      }
    } else {
      let insertValue = key;
      if (isScientific) {
        if (['sin', 'cos', 'tan', 'sqrt', 'abs', 'arg', 're', 'im'].includes(key)) insertValue = `${key}(`;
        else if (key === 'log') insertValue = 'log10(';
        else if (key === 'pow') insertValue = '^';
        else if (key === 'π') insertValue = 'π';
        else if (key === 'e') insertValue = 'e';
        else if (key === 'i') insertValue = 'i';
      }
      setInput(prev => prev + insertValue);
    }
  };

  const buttons = [
    ['AC', 'C', '(', ')'],
    ['7', '8', '9', '/'],
    ['4', '5', '6', '*'],
    ['1', '2', '3', '-'],
    ['0', '.', '%', '+'],
  ];

  const scientificButtons = [
    'sin', 'cos', 'tan', 'log', 'i',
    'sqrt', 'pow', 'π', 'e', 'abs',
    'lim', 'Σ', 'arg', 're', 'im'
  ];

  return (
    <div className="space-y-3 md:space-y-6">
      <div className="border border-[var(--border-primary)] p-4 md:p-6 bg-[var(--bg-secondary)] shadow-[2px_2px_0px_0px_var(--shadow-color)] md:shadow-[4px_4px_0px_0px_var(--shadow-color)]">
        <div className="text-[9px] font-mono uppercase tracking-widest opacity-40 mb-1">Expression</div>
        <div className="relative">
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && calculate()}
            className="w-full text-2xl md:text-4xl font-mono bg-transparent border-none focus:ring-0 p-0 pr-20"
            placeholder="0"
          />
          <div className="absolute right-0 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {onScan && (
              <button 
                onClick={() => {
                  haptic('medium');
                  onScan();
                }}
                className="p-1.5 hover:bg-[var(--accent-muted)] transition-colors group flex flex-col items-center"
                title="Scan Equation"
              >
                <Camera className="w-4 h-4 md:w-5 md:h-5 opacity-40 group-hover:opacity-100" />
                <span className="text-[6px] font-mono uppercase tracking-tighter opacity-0 group-hover:opacity-40">Scan</span>
              </button>
            )}
            {input && (
              <button 
                onClick={() => handleKey('C')}
                className="p-1.5 hover:bg-[var(--accent-muted)] transition-colors opacity-40 hover:opacity-100"
              >
                <Delete className="w-4 h-4 md:w-5 md:h-5" />
              </button>
            )}
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-[var(--border-primary)]/10 flex justify-between items-center">
          <div className="text-[9px] font-mono uppercase tracking-widest opacity-40">Result</div>
          <div className={`text-lg md:text-2xl font-mono ${error ? 'text-red-500' : ''} truncate max-w-[150px] md:max-w-none text-right`}>
            {error || result || '0'}
            {complexData && !error && (
              <div className="text-[10px] opacity-60 mt-1 uppercase tracking-widest">
                {complexData.polar}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="lg:grid lg:grid-cols-2 lg:gap-8 items-start">
        <div className="space-y-3 md:space-y-6">
          <div className="grid grid-cols-5 gap-1 md:gap-2">
            {scientificButtons.map(btn => (
              <button 
                key={btn}
                onClick={() => handleKey(btn, true)}
                className="p-3 border border-[var(--border-primary)] text-[9px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] transition-colors"
              >
                {btn}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button 
              onClick={() => {
                haptic('medium');
                setIsUnitsModalOpen(true);
              }}
              className="p-3 border border-[var(--border-primary)] bg-[var(--accent-muted)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] transition-colors flex items-center justify-center gap-2"
            >
              <Ruler className="w-4 h-4" />
              Units
            </button>
            <button 
              onClick={() => {
                haptic('medium');
                setIsConstantsModalOpen(true);
              }}
              className="p-3 border border-[var(--border-primary)] bg-[var(--accent-muted)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] transition-colors flex items-center justify-center gap-2"
            >
              <Hash className="w-4 h-4" />
              Constants
            </button>
          </div>

          <div className="bg-[var(--accent-muted)] p-4 border border-[var(--border-primary)]/10 space-y-4">
            <div className="flex justify-between items-center">
              <p className="text-[10px] font-mono uppercase tracking-widest opacity-40">
                Engine: math.js v13.0
              </p>
              <div className="flex gap-4">
                <button 
                    onClick={() => {
                      haptic('medium');
                      onSolve(input, 'evaluation');
                    }}
                  className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest opacity-40 hover:opacity-100 transition-opacity"
                >
                  <HelpCircle className="w-3 h-3" />
                  Logic
                </button>

                {onSaveFormula && (
                  <button 
                      onClick={() => {
                        haptic('medium');
                        onSaveFormula(input);
                      }}
                    className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest opacity-40 hover:opacity-100 transition-opacity"
                  >
                    <Save className="w-3 h-3" />
                    Save
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-1 md:gap-2 mt-3 lg:mt-0">
          <div className="grid grid-cols-4 gap-1 md:gap-2">
            {buttons.flat().map(btn => (
              <button 
                key={btn}
                onClick={() => handleKey(btn)}
                className={`
                  p-4 md:p-6 border border-[var(--border-primary)] text-xl font-mono transition-all
                  ${btn === 'AC' ? 'text-red-500 font-bold bg-red-500/5' : 'hover:bg-[var(--accent-muted)]'}
                  ${['/', '*', '-', '+', '(', ')'].includes(btn) ? 'bg-[var(--accent-muted)]' : ''}
                `}
              >
                {btn}
              </button>
            ))}
            <button 
              onClick={() => handleKey('=')}
              className="col-span-4 p-4 md:p-5 border border-[var(--border-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] text-2xl font-mono hover:opacity-90 transition-all focus:outline-none"
            >
              =
            </button>
          </div>
        </div>
      </div>

      <ConstantsModal 
        isOpen={isConstantsModalOpen} 
        onClose={() => setIsConstantsModalOpen(false)}
        onSelect={(val) => setInput(prev => prev + val)}
      />
      <UnitsModal 
        isOpen={isUnitsModalOpen} 
        onClose={() => setIsUnitsModalOpen(false)}
        onSelect={(val) => setInput(prev => prev + val)}
      />
    </div>
  );
}
