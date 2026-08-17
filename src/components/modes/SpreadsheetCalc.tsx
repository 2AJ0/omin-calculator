import { useState } from 'react';
import * as math from 'mathjs';

export default function SpreadsheetCalc() {
  const [data, setData] = useState<string[][]>(
    Array(10).fill(0).map(() => Array(5).fill(''))
  );

  const updateCell = (r: number, c: number, val: string) => {
    if (val.length > 200) return; // Prevent excessively large cell expressions
    const newData = [...data];
    newData[r][c] = val;
    setData(newData);
  };

  const evaluateCell = (val: string) => {
    if (val.startsWith('=')) {
      try {
        // Create scope for cell references
        const scope: Record<string, number> = {};
        data.forEach((row, r) => {
          row.forEach((cellVal, c) => {
            const cellName = `${String.fromCharCode(65 + c)}${r + 1}`;
            // Only add to scope if it's a valid number
            const evaluated = cellVal.startsWith('=') ? "" : cellVal;
            const num = parseFloat(evaluated);
            if (!isNaN(num)) {
              scope[cellName] = num;
            }
          });
        });

        const cleanedVal = val.substring(1).toUpperCase().replace(/π/g, 'pi').replace(/φ/g, 'phi');
        const result = math.evaluate(cleanedVal, scope);
        return typeof result === 'number' ? result.toFixed(2) : result.toString();
      } catch (e) {
        return '#ERR';
      }
    }
    return val;
  };

  return (
    <div className="border border-[#141414] overflow-x-auto bg-white">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className="w-10 border border-[#141414] bg-[#141414]/5 p-2 text-[8px] font-mono uppercase opacity-40">#</th>
            {['A', 'B', 'C', 'D', 'E'].map(h => (
              <th key={h} className="border border-[#141414] bg-[#141414]/5 p-2 text-[10px] font-mono uppercase tracking-widest">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, r) => (
            <tr key={r}>
              <td className="border border-[#141414] bg-[#141414]/5 p-2 text-[8px] font-mono text-center opacity-40">{r + 1}</td>
              {row.map((cell, c) => (
                <td key={c} className="border border-[#141414] p-0 min-w-[120px]">
                  <input 
                    type="text"
                    value={cell}
                    onChange={(e) => updateCell(r, c, e.target.value)}
                    className="w-full h-full p-3 bg-transparent border-none focus:ring-1 focus:ring-[#141414] font-mono text-xs"
                    placeholder=""
                  />
                  {cell.startsWith('=') && (
                    <div className="px-3 pb-1 text-[8px] font-mono text-blue-600 uppercase">
                      Result: {evaluateCell(cell)}
                    </div>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
