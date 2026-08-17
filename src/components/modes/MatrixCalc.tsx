import { useState, useEffect } from 'react';
import * as math from 'mathjs';
import { Plus, Minus, X, HelpCircle } from 'lucide-react';
import { haptic } from '../../lib/utils';
import { saveToHistory } from '../../lib/history';

interface MatrixCalcProps {
  onSolve: (eq: string, op: string) => void;
  initialState?: any;
}

export default function MatrixCalc({ onSolve, initialState }: MatrixCalcProps) {
  const [matrixA, setMatrixA] = useState([[0, 0], [0, 0]]);
  const [matrixB, setMatrixB] = useState([[0, 0], [0, 0]]);
  const [scalar, setScalar] = useState(1);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialState) {
      if (initialState.matrixA) setMatrixA(initialState.matrixA);
      if (initialState.matrixB) setMatrixB(initialState.matrixB);
      if (initialState.scalar) setScalar(initialState.scalar);
    }
  }, [initialState]);

  const resizeMatrix = (matrix: 'A' | 'B', rows: number, cols: number) => {
    setError(null);
    haptic('light');
    const validRows = Math.max(1, Math.min(10, rows));
    const validCols = Math.max(1, Math.min(10, cols));
    const currentMatrix = matrix === 'A' ? matrixA : matrixB;
    const newMatrix = Array.from({ length: validRows }, (_, i) => 
      Array.from({ length: validCols }, (_, j) => 
        (currentMatrix[i] && currentMatrix[i][j] !== undefined) ? currentMatrix[i][j] : 0
      )
    );
    if (matrix === 'A') setMatrixA(newMatrix);
    else setMatrixB(newMatrix);
  };

  const updateMatrix = (matrix: 'A' | 'B', row: number, col: number, val: string) => {
    setError(null);
    const numVal = parseFloat(val) || 0;
    if (matrix === 'A') {
      const newM = [...matrixA];
      newM[row][col] = numVal;
      setMatrixA(newM);
    } else {
      const newM = [...matrixB];
      newM[row][col] = numVal;
      setMatrixB(newM);
    }
  };

  const handlePaste = (e: React.ClipboardEvent, matrix: 'A' | 'B', startRow: number, startCol: number) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text');
    
    // Parse rows (new line) and columns (tab or comma)
    const rows = text.trim().split(/\r?\n/).map(row => row.split(/[\t,]/).map(val => {
      const parsed = parseFloat(val.trim());
      return isNaN(parsed) ? 0 : parsed;
    }));
    
    if (rows.length === 0) return;
    
    const currentMatrix = matrix === 'A' ? matrixA : matrixB;
    const currentRows = currentMatrix.length;
    const currentCols = currentMatrix[0].length;
    
    const neededRows = Math.min(10, Math.max(currentRows, startRow + rows.length));
    const neededCols = Math.min(10, Math.max(currentCols, startCol + rows[0].length));
    
    // Create work matrix with potentially new dimensions
    const newMatrix = Array.from({ length: neededRows }, (_, i) => 
      Array.from({ length: neededCols }, (_, j) => 
        (currentMatrix[i] && currentMatrix[i][j] !== undefined) ? currentMatrix[i][j] : 0
      )
    );
    
    // Fill with pasted values
    rows.forEach((row, i) => {
      row.forEach((val, j) => {
        const r = startRow + i;
        const c = startCol + j;
        if (r < 10 && c < 10) {
          newMatrix[r][c] = val;
        }
      });
    });
    
    if (matrix === 'A') setMatrixA(newMatrix);
    else setMatrixB(newMatrix);
    haptic('medium');
  };

  const calculate = (op: string) => {
    haptic('medium');
    setError(null);
    try {
      let res;
      if (op === 'add') res = math.add(matrixA, matrixB);
      if (op === 'sub') res = math.subtract(matrixA, matrixB);
      if (op === 'mul') res = math.multiply(matrixA, matrixB);
      if (op === 'detA') res = math.det(matrixA);
      if (op === 'detB') res = math.det(matrixB);
      if (op === 'invA') res = math.inv(matrixA);
      if (op === 'invB') res = math.inv(matrixB);
      if (op === 'transA') res = math.transpose(matrixA);
      if (op === 'transB') res = math.transpose(matrixB);
      if (op === 'scalarA') res = math.multiply(matrixA, scalar);
      if (op === 'scalarB') res = math.multiply(matrixB, scalar);
      setResult(res);

      saveToHistory({
        type: 'matrix',
        title: op,
        content: JSON.stringify({ matrixA, matrixB, scalar }),
        solution: Array.isArray(res) ? 'Matrix Result' : String(res)
      });
    } catch (err: any) {
      setError(err.message || 'Operation failed');
      setResult(null);
    }
  };

  const renderMatrix = (m: number[][], type: 'A' | 'B') => (
    <div className="space-y-4 text-[var(--text-primary)]">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
        <span className="font-serif italic text-lg">Matrix {type}</span>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            <span className="text-[8px] font-mono uppercase tracking-tighter opacity-40">Rows</span>
            <input 
              type="number" 
              min="1" 
              max="10" 
              value={m.length} 
              onChange={(e) => resizeMatrix(type, parseInt(e.target.value) || 1, m[0].length)}
              className="w-10 border border-[var(--border-primary)] bg-[var(--bg-primary)] p-1 text-center font-mono text-[10px] text-[var(--text-primary)]"
            />
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[8px] font-mono uppercase tracking-tighter opacity-40">Cols</span>
            <input 
              type="number" 
              min="1" 
              max="10" 
              value={m[0].length} 
              onChange={(e) => resizeMatrix(type, m.length, parseInt(e.target.value) || 1)}
              className="w-10 border border-[var(--border-primary)] bg-[var(--bg-primary)] p-1 text-center font-mono text-[10px] text-[var(--text-primary)]"
            />
          </div>
        </div>
      </div>
      <div className="grid gap-1 md:gap-2 border-l border-r border-[var(--border-primary)] px-1 md:px-2 py-1" style={{ gridTemplateColumns: `repeat(${m[0].length}, minmax(0, 1fr))` }}>
        {m.map((row, i) => row.map((val, j) => (
          <input 
            key={`${i}-${j}`}
            type="number"
            value={val}
            onChange={(e) => updateMatrix(type, i, j, e.target.value)}
            onPaste={(e) => handlePaste(e, type, i, j)}
            className="w-full bg-transparent border border-[var(--border-primary)]/10 p-1 md:p-2 text-center font-mono text-[10px] md:text-xs focus:border-[var(--border-primary)] focus:ring-0 text-[var(--text-primary)]"
          />
        )))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-12 items-start">
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {renderMatrix(matrixA, 'A')}
            {renderMatrix(matrixB, 'B')}
          </div>
        </div>

        <div className="space-y-6 mt-6 lg:mt-0">
          <div className="border border-[var(--border-primary)] p-6 bg-[var(--bg-secondary)] space-y-4 text-[var(--text-primary)]">
            <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">
              Scale Factor (k)
            </label>
            <div className="flex gap-4 items-center">
              <input 
                type="number"
                value={scalar}
                onChange={(e) => setScalar(parseFloat(e.target.value) || 0)}
                className="flex-1 bg-transparent border border-[var(--border-primary)]/10 p-3 font-mono text-sm focus:ring-0 text-[var(--text-primary)]"
                placeholder="Enter scalar k"
              />
              <div className="flex gap-2">
                <button 
                  onClick={() => calculate('scalarA')} 
                  className="px-4 py-2 border border-[var(--border-primary)] text-[9px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors"
                >
                  k × A
                </button>
                <button 
                  onClick={() => calculate('scalarB')} 
                  className="px-4 py-2 border border-[var(--border-primary)] text-[9px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors"
                >
                  k × B
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 text-[var(--text-primary)]">
              <label className="text-[10px] font-mono uppercase tracking-widest opacity-40">
                Operations
              </label>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button onClick={() => calculate('add')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">A + B</button>
              <button onClick={() => calculate('sub')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">A - B</button>
              <button onClick={() => calculate('mul')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">A × B</button>
              
              <button onClick={() => calculate('detA')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">det(A)</button>
              <button onClick={() => calculate('invA')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">inv(A)</button>
              <button onClick={() => calculate('transA')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">Aᵀ</button>
              
              <button onClick={() => calculate('detB')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">det(B)</button>
              <button onClick={() => calculate('invB')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">inv(B)</button>
              <button onClick={() => calculate('transB')} className="px-3 py-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] text-[var(--text-primary)] transition-colors">Bᵀ</button>
            </div>

            <div className="flex flex-wrap gap-4 pt-2">
              <button 
                onClick={() => {
                  haptic('light');
                  onSolve(JSON.stringify(matrixA), 'determinant of matrix A');
                }}
                className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest opacity-40 hover:opacity-100 transition-opacity text-[var(--text-primary)]"
              >
                <HelpCircle className="w-3 h-3" />
                Logic (det A)
              </button>
              <button 
                onClick={() => {
                  haptic('light');
                  onSolve(JSON.stringify(matrixB), 'determinant of matrix B');
                }}
                className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest opacity-40 hover:opacity-100 transition-opacity text-[var(--text-primary)]"
              >
                <HelpCircle className="w-3 h-3" />
                Logic (det B)
              </button>
            </div>
            
            <p className="text-[9px] font-mono uppercase tracking-widest opacity-40 text-[var(--text-primary)]">
              Hint: Paste Excel/CSV data directly into matrix cells
            </p>
          </div>

          {error && (
            <div className="p-4 border border-red-500 bg-red-500/10 text-red-500 text-xs font-mono uppercase tracking-widest">
              {error}
            </div>
          )}

          {result !== null && (
            <div className="border border-[var(--border-primary)] p-6 bg-[var(--accent-muted)] relative group text-[var(--text-primary)]">
              <button 
                onClick={() => setResult(null)}
                className="absolute top-4 right-4 text-[9px] font-mono uppercase tracking-widest opacity-0 group-hover:opacity-40 hover:opacity-100 transition-opacity"
              >
                Clear
              </button>
              <div className="text-[10px] font-mono uppercase tracking-widest opacity-40 mb-4">Result</div>
              {Array.isArray(result) ? (
                <div className="grid gap-2 border-l border-r border-[var(--border-primary)] px-2 py-1 bg-[var(--bg-secondary)]" style={{ gridTemplateColumns: `repeat(${result[0].length}, minmax(0, 1fr))` }}>
                  {result.map((row: any[]) => row.map((val, j) => (
                    <div key={j} className="p-1 px-2 text-center font-mono text-xs">{typeof val === 'number' ? val.toFixed(2) : val.toString()}</div>
                  )))}
                </div>
              ) : (
                <div className="text-2xl font-mono p-2 bg-[var(--bg-secondary)] border border-[var(--border-primary)]/10">{result.toString()}</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
