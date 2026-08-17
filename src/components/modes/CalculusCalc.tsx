import { useState, useEffect, useMemo } from 'react';
import * as math from 'mathjs';
import { Camera, HelpCircle, Loader2 } from 'lucide-react';
import { haptic } from '../../lib/utils';
import { useSettings } from '../../context/SettingsContext';
import { saveToHistory } from '../../lib/history';

interface CalculusCalcProps {
  initialValue?: string;
  defaultMode?: 'calculus' | 'limit' | 'summation';
  onSolve: (eq: string, op: string) => void;
  onScan?: () => void;
}

export default function CalculusCalc({ initialValue = '', defaultMode = 'calculus', onSolve, onScan }: CalculusCalcProps) {
  const { settings } = useSettings();
  const [expression, setExpression] = useState(initialValue);
  const [variable, setVariable] = useState('x');
  const [lowerBound, setLowerBound] = useState('');
  const [upperBound, setUpperBound] = useState('');
  const [limitTo, setLimitTo] = useState('');
  const [calcMode, setCalcMode] = useState<'calculus' | 'limit' | 'summation'>(defaultMode);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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
    if (initialValue) setExpression(initialValue);
  }, [initialValue]);

  const cleanExpression = (expr: string) => {
    return expr.replace(/π/g, 'pi').replace(/φ/g, 'phi');
  };

  const calculateLimit = () => {
    haptic('medium');
    try {
      const cleaned = cleanExpression(expression);
      const f = mathInstance.compile(cleaned);
      const c = mathInstance.evaluate(cleanExpression(limitTo));
      
      // Numerical approximation from both sides
      const eps = 1e-9;
      const valLeft = f.evaluate({ [variable]: c - eps });
      const valRight = f.evaluate({ [variable]: c + eps });
      
      const avg = (valLeft + valRight) / 2;
      
      if (Math.abs(valLeft - valRight) > 0.01) {
        setResult('Limit might not exist or function is discontinuous');
      } else {
        const res = mathInstance.format(avg, { precision: 10 });
        setResult(res);
        saveToHistory({
          type: 'calculus',
          title: `lim ${variable}->${c} ${expression}`,
          content: expression,
          solution: res
        });
      }
      setError(null);
    } catch (err: any) {
      if (err.message && (err.message.includes('Unexpected end of expression') || err.message.includes('prematurely'))) {
        setError('Incomplete limit expression or point');
      } else {
        setError('Invalid limit point or expression');
      }
    }
  };

  const calculateSummation = () => {
    haptic('medium');
    try {
      const cleaned = cleanExpression(expression);
      const f = mathInstance.compile(cleaned);
      const start = Math.round(mathInstance.evaluate(cleanExpression(lowerBound)));
      const end = Math.round(mathInstance.evaluate(cleanExpression(upperBound)));
      
      if (end - start > 10000) {
        setError('Summation range too large (max 10,000 steps)');
        return;
      }

      let total = 0;
      for (let i = start; i <= end; i++) {
        total += f.evaluate({ [variable]: i });
      }
      
      const res = mathInstance.format(total, { precision: 10 });
      setResult(res);
      saveToHistory({
        type: 'calculus',
        title: `Σ(n=${start} to ${end}) ${expression}`,
        content: expression,
        solution: res
      });
      setError(null);
    } catch (err: any) {
      if (err.message && (err.message.includes('Unexpected end of expression') || err.message.includes('prematurely'))) {
        setError('Incomplete summation expression or bounds');
      } else {
        setError('Invalid summation bounds or expression');
      }
    }
  };

  const handleDerive = () => {
    haptic('medium');
    try {
      const cleaned = cleanExpression(expression);
      const derivative = mathInstance.derivative(cleaned, variable);
      const res = derivative.toString();
      setResult(res);
      saveToHistory({
        type: 'calculus',
        title: `d/d${variable} (${expression})`,
        content: expression,
        solution: res
      });
      setError(null);
    } catch (err: any) {
      if (err.message && (err.message.includes('Unexpected end of expression') || err.message.includes('prematurely'))) {
        setError('Incomplete derivative expression');
      } else {
        setError('Invalid expression for derivation');
      }
    }
  };

  const handleIntegrate = () => {
    haptic('medium');
    const cleaned = cleanExpression(expression);
    if (lowerBound && upperBound) {
      try {
        const f = mathInstance.compile(cleaned);
        const a = mathInstance.evaluate(cleanExpression(lowerBound));
        const b = mathInstance.evaluate(cleanExpression(upperBound));
        const n = 1000;
        const h = (b - a) / n;
        
        let sum = f.evaluate({ [variable]: a }) + f.evaluate({ [variable]: b });
        for (let i = 1; i < n; i++) {
          const x = a + i * h;
          sum += (i % 2 === 0 ? 2 : 4) * f.evaluate({ [variable]: x });
        }
        
        const finalRes = (h / 3) * sum;
        const formatted = mathInstance.format(finalRes, { precision: 14 });
        setResult(formatted);
        saveToHistory({
          type: 'calculus',
          title: `∫(${lowerBound}..${upperBound}) ${expression} d${variable}`,
          content: expression,
          solution: formatted
        });
        setError(null);
      } catch (err: any) {
        if (err.message && (err.message.includes('Unexpected end of expression') || err.message.includes('prematurely'))) {
          setError('Incomplete integral expression or bounds');
        } else {
          setError('Invalid bounds or expression');
        }
      }
    } else {
      onSolve(expression, `indefinite integration with respect to ${variable}`);
      setResult('Check Step-by-Step panel for symbolic integration');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {(['calculus', 'limit', 'summation'] as const).map(mode => (
          <button
            key={mode}
            onClick={() => {
              haptic('light');
              setCalcMode(mode);
              setResult(null);
              setError(null);
            }}
            className={`px-4 py-2 text-[10px] font-mono uppercase tracking-widest border border-[var(--border-primary)] transition-all ${
              calcMode === mode ? 'bg-[var(--text-primary)] text-[var(--bg-primary)]' : 'hover:bg-[var(--accent-muted)]'
            }`}
          >
            {mode === 'calculus' ? 'Calculus (d/dx, ∫)' : mode === 'limit' ? 'Limits (lim)' : 'Summation (Σ)'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-8 items-start">
        <div className="border border-[var(--border-primary)] p-6 bg-[var(--bg-secondary)] space-y-6">
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">
                {calcMode === 'summation' ? 'Expression a_{n}' : `Function f(${variable})`}
              </label>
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
            <input 
              type="text" 
              value={expression}
              onChange={(e) => setExpression(e.target.value)}
              className="w-full text-2xl font-mono bg-transparent border-b border-[var(--border-primary)]/10 focus:border-[var(--border-primary)] focus:ring-0 p-0 transition-colors"
              placeholder={calcMode === 'summation' ? "n^2" : "x^2 + 2x + 1"}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">Var</label>
              <input 
                type="text" 
                value={variable}
                onChange={(e) => setVariable(e.target.value)}
                className="w-full text-lg font-mono bg-transparent border-b border-[var(--border-primary)]/10 focus:border-[var(--border-primary)] focus:ring-0 p-0"
              />
            </div>
            
            {calcMode === 'limit' ? (
              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">Point (c)</label>
                <input 
                  type="text" 
                  value={limitTo}
                  onChange={(e) => setLimitTo(e.target.value)}
                  className="w-full text-lg font-mono bg-transparent border-b border-[var(--border-primary)]/10 focus:border-[var(--border-primary)] focus:ring-0 p-0"
                  placeholder="0"
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">
                    Min
                  </label>
                  <input 
                    type="text" 
                    value={lowerBound}
                    onChange={(e) => setLowerBound(e.target.value)}
                    className="w-full text-lg font-mono bg-transparent border-b border-[var(--border-primary)]/10 focus:border-[var(--border-primary)] focus:ring-0 p-0"
                    placeholder="a"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">
                    Max
                  </label>
                  <input 
                    type="text" 
                    value={upperBound}
                    onChange={(e) => setUpperBound(e.target.value)}
                    className="w-full text-lg font-mono bg-transparent border-b border-[var(--border-primary)]/10 focus:border-[var(--border-primary)] focus:ring-0 p-0"
                    placeholder="b"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6 mt-6 lg:mt-0">
          <div className="flex flex-col sm:flex-row gap-4">
            {calcMode === 'calculus' && (
              <>
                <button 
                  onClick={handleDerive}
                  className="flex-1 bg-[var(--text-primary)] text-[var(--bg-primary)] py-4 text-xs font-mono uppercase tracking-widest hover:opacity-90 transition-all font-bold"
                >
                  Differentiate
                </button>
                <button 
                  onClick={handleIntegrate}
                  className="flex-1 border border-[var(--border-primary)] py-4 text-xs font-mono uppercase tracking-widest hover:bg-[var(--accent-muted)] transition-colors"
                >
                  Integrate
                </button>
              </>
            )}
            {calcMode === 'limit' && (
              <button 
                onClick={calculateLimit}
                className="flex-1 bg-[var(--text-primary)] text-[var(--bg-primary)] py-4 text-xs font-mono uppercase tracking-widest hover:opacity-90 transition-all font-bold"
              >
                Solve Limit
              </button>
            )}
            {calcMode === 'summation' && (
              <button 
                onClick={calculateSummation}
                className="flex-1 bg-[var(--text-primary)] text-[var(--bg-primary)] py-4 text-xs font-mono uppercase tracking-widest hover:opacity-90 transition-all font-bold"
              >
                Calculate Sum
              </button>
            )}
          </div>

          {(result || error) && (
            <div className={`border p-6 bg-[var(--accent-muted)] ${error ? 'border-red-500' : 'border-[var(--border-primary)]'}`}>
              <div className="text-[10px] font-mono uppercase tracking-widest opacity-40 mb-2">{error ? 'Error' : 'Result'}</div>
              <div className={`text-xl font-mono break-all ${error ? 'text-red-500' : ''}`}>{error || result}</div>
            </div>
          )}

          <div className="flex flex-wrap gap-4 pt-2">
            {calcMode === 'calculus' && (
              <>
                <button 
                  onClick={() => {
                    haptic('light');
                    onSolve(expression, `derivative with respect to ${variable}`);
                  }}
                  className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest opacity-40 hover:opacity-100 transition-opacity"
                >
                  <HelpCircle className="w-3 h-3" />
                  Logic (d/dx)
                </button>
                <button 
                  onClick={() => {
                    haptic('light');
                    onSolve(expression, `integral with respect to ${variable} from ${lowerBound || '-∞'} to ${upperBound || '∞'}`);
                  }}
                  className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest opacity-40 hover:opacity-100 transition-opacity"
                >
                  <HelpCircle className="w-3 h-3" />
                  Logic (∫)
                </button>
              </>
            )}
            {calcMode === 'limit' && (
              <button 
                onClick={() => {
                  haptic('light');
                  onSolve(expression, `limit with respect to ${variable} as it approaches ${limitTo}`);
                }}
                className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest opacity-40 hover:opacity-100 transition-opacity"
              >
                <HelpCircle className="w-3 h-3" />
                Explain Limit
              </button>
            )}
            {calcMode === 'summation' && (
              <button 
                onClick={() => {
                  haptic('light');
                  onSolve(expression, `summation of ${expression} with respect to ${variable} from ${lowerBound} to ${upperBound}`);
                }}
                className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest opacity-40 hover:opacity-100 transition-opacity"
              >
                <HelpCircle className="w-3 h-3" />
                Explain Summation
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
