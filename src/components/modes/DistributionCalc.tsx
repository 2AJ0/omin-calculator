import { useState, useEffect } from 'react';
import * as math from 'mathjs';

interface DistributionCalcProps {
  initialState?: any;
}

export default function DistributionCalc({ initialState }: DistributionCalcProps) {
  const [type, setType] = useState<'normal' | 'poisson' | 'binomial'>('normal');
  const [params, setParams] = useState({ mean: 0, std: 1, x: 0, lambda: 1, n: 10, p: 0.5 });
  const [result, setResult] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialState) {
      if (initialState.type) setType(initialState.type);
      if (initialState.params) setParams(initialState.params);
    }
  }, [initialState]);

  const calculate = () => {
    try {
      setError(null);
      let res = 0;
      if (type === 'normal') {
        const { mean, std, x } = params;
        if (std <= 0) {
          setError('Standard deviation must be greater than 0');
          return;
        }
        res = (1 / (std * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * Math.pow((x - mean) / std, 2));
      } else if (type === 'poisson') {
        const { lambda, x } = params;
        if (lambda <= 0) {
          setError('Lambda must be greater than 0');
          return;
        }
        if (x < 0) {
          setError('Value x must be non-negative');
          return;
        }
        res = (Math.pow(lambda, x) * Math.exp(-lambda)) / math.factorial(x);
      } else if (type === 'binomial') {
        const { n, p, x } = params;
        if (n < 0 || !Number.isInteger(n)) {
          setError('Number of trials n must be a non-negative integer');
          return;
        }
        if (p < 0 || p > 1) {
          setError('Probability p must be between 0 and 1');
          return;
        }
        if (x < 0 || x > n || !Number.isInteger(x)) {
          setError('Value x must be an integer between 0 and n');
          return;
        }
        res = math.combinations(n, x) * Math.pow(p, x) * Math.pow(1 - p, n - x);
      }
      setResult(res);
    } catch (e) {
      setError('Invalid parameters');
    }
  };

  return (
    <div className="space-y-6 text-[var(--text-primary)]">
      <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-8 items-start">
        <div className="border border-[var(--border-primary)] p-6 bg-[var(--bg-secondary)] space-y-6">
          <div className="flex flex-col sm:flex-row gap-2">
            {['normal', 'poisson', 'binomial'].map(t => (
              <button 
                key={t}
                onClick={() => setType(t as any)}
                className={`flex-1 py-2 text-[9px] font-mono uppercase tracking-widest border border-[var(--border-primary)] ${type === t ? 'bg-[var(--text-primary)] text-[var(--bg-primary)]' : 'hover:bg-[var(--accent-muted)]'}`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-6">
            {type === 'normal' && (
              <>
                <div className="space-y-1">
                  <label className="text-[8px] font-mono uppercase opacity-40">Mean (μ)</label>
                  <input type="number" value={params.mean} onChange={e => setParams({...params, mean: parseFloat(e.target.value)})} className="w-full bg-transparent border-b border-[var(--border-primary)]/10 p-2 font-mono text-sm focus:border-[var(--border-primary)] focus:ring-0 text-[var(--text-primary)]" />
                </div>
                <div className="space-y-1">
                  <label className="text-[8px] font-mono uppercase opacity-40">Std Dev (σ)</label>
                  <input type="number" value={params.std} onChange={e => setParams({...params, std: parseFloat(e.target.value)})} className="w-full bg-transparent border-b border-[var(--border-primary)]/10 p-2 font-mono text-sm focus:border-[var(--border-primary)] focus:ring-0 text-[var(--text-primary)]" />
                </div>
              </>
            )}
            {type === 'poisson' && (
              <div className="space-y-1">
                <label className="text-[8px] font-mono uppercase opacity-40">Lambda (λ)</label>
                <input type="number" value={params.lambda} onChange={e => setParams({...params, lambda: parseFloat(e.target.value)})} className="w-full bg-transparent border-b border-[var(--border-primary)]/10 p-2 font-mono text-sm focus:border-[var(--border-primary)] focus:ring-0 text-[var(--text-primary)]" />
              </div>
            )}
            {type === 'binomial' && (
              <>
                <div className="space-y-1">
                  <label className="text-[8px] font-mono uppercase opacity-40">Trials (n)</label>
                  <input type="number" value={params.n} onChange={e => setParams({...params, n: parseInt(e.target.value)})} className="w-full bg-transparent border-b border-[var(--border-primary)]/10 p-2 font-mono text-sm focus:border-[var(--border-primary)] focus:ring-0 text-[var(--text-primary)]" />
                </div>
                <div className="space-y-1">
                  <label className="text-[8px] font-mono uppercase opacity-40">Prob (p)</label>
                  <input type="number" step="0.1" value={params.p} onChange={e => setParams({...params, p: parseFloat(e.target.value)})} className="w-full bg-transparent border-b border-[var(--border-primary)]/10 p-2 font-mono text-sm focus:border-[var(--border-primary)] focus:ring-0 text-[var(--text-primary)]" />
                </div>
              </>
            )}
            <div className="space-y-1">
              <label className="text-[8px] font-mono uppercase opacity-40">Value (x)</label>
              <input type="number" value={params.x} onChange={e => setParams({...params, x: parseFloat(e.target.value)})} className="w-full bg-transparent border-b border-[var(--border-primary)]/10 p-2 font-mono text-sm focus:border-[var(--border-primary)] focus:ring-0 text-[var(--text-primary)]" />
            </div>
          </div>

          <button 
            onClick={calculate}
            className="w-full bg-[var(--text-primary)] text-[var(--bg-primary)] py-4 text-xs font-mono uppercase tracking-widest hover:opacity-90 transition-all font-bold"
          >
            Calculate Prob
          </button>
        </div>

        <div className="space-y-6 mt-6 lg:mt-0">
          {result !== null && !error && (
            <div className="border border-[var(--border-primary)] p-6 bg-[var(--accent-muted)]">
              <div className="text-[10px] font-mono uppercase tracking-widest opacity-40 mb-2">P(X = x)</div>
              <div className="text-3xl font-mono">{result.toFixed(6)}</div>
              <div className="mt-4 text-[10px] opacity-40 font-mono">
                {type.toUpperCase()} Distribution PDF at x={params.x}
              </div>
            </div>
          )}

          {error && (
            <div className="p-4 border border-red-500 bg-red-500/10 text-red-500 text-[10px] font-mono uppercase tracking-widest">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
