import React, { useState, useEffect } from 'react';
import { Clock, Trash2, ChevronRight, FileText, Camera, Cpu, Sparkles } from 'lucide-react';
import { getHistory, clearHistory, HistoryItem } from '../../lib/history';
import { motion, AnimatePresence } from 'motion/react';
import { haptic } from '../../lib/utils';

export default function HistoryMode() {
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    setHistory(getHistory());
  }, []);

  const handleClear = () => {
    haptic('medium');
    if (confirm('Clear all session history?')) {
      clearHistory();
      setHistory([]);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'scan': return <Camera className="w-4 h-4" />;
      case 'circuit': return <Cpu className="w-4 h-4" />;
      case 'paper': return <FileText className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex justify-between items-end">
        <div className="space-y-2">
          <h2 className="font-serif italic text-3xl">Session History</h2>
          <p className="text-[10px] font-mono uppercase tracking-widest opacity-40">Your recent lab logs and solved problems</p>
        </div>
        {history.length > 0 && (
          <button 
            onClick={handleClear}
            className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-red-500 hover:opacity-70 transition-opacity"
          >
            <Trash2 className="w-3 h-3" />
            Clear All
          </button>
        )}
      </div>

      <div className="space-y-4">
        {history.length > 0 ? (
          history.map((item) => (
            <div key={item.id} className="border border-[var(--border-primary)] bg-[var(--bg-secondary)] group hover:shadow-[4px_4px_0px_0px_var(--shadow-color)] transition-all">
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-[#141414] text-[#E4E3E0]">
                      {getIcon(item.type)}
                    </div>
                    <div>
                      <h3 className="font-serif italic text-lg">{item.title}</h3>
                      <p className="text-[9px] font-mono uppercase tracking-widest opacity-40">
                        {new Date(item.timestamp).toLocaleString()} • {item.type}
                      </p>
                    </div>
                  </div>
                  <Sparkles className="w-4 h-4 opacity-10" />
                </div>
                
                {item.solution && (
                  <div className="mt-4 p-4 bg-[#141414]/5 md:p-6">
                    <div className="text-[8px] font-mono uppercase tracking-widest opacity-40 mb-2">Stored Solution</div>
                    <div className="text-xs font-sans whitespace-pre-wrap line-clamp-3">
                      {item.solution}
                    </div>
                  </div>
                )}

                <div className="mt-4 pt-4 border-t border-[#141414]/10 flex justify-end">
                  <button 
                    onClick={() => haptic('light')}
                    className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest opacity-40 group-hover:opacity-100 transition-opacity"
                  >
                    View Details <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="py-20 flex flex-col items-center justify-center opacity-20 text-center">
            <Clock className="w-12 h-12 mb-4" />
            <p className="font-serif italic text-xl">No history found</p>
            <p className="text-[10px] font-mono uppercase tracking-widest mt-2">Start solving to see your logs here</p>
          </div>
        )}
      </div>
    </div>
  );
}
