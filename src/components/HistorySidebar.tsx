import React, { useState, useEffect } from 'react';
import { Clock, Trash2, Camera, Cpu, FileText, Activity, ChevronRight } from 'lucide-react';
import { getHistory, clearHistory, HistoryItem } from '../lib/history';
import { motion, AnimatePresence } from 'motion/react';
import { haptic } from '../lib/utils';
import { CalcMode } from '../types';

interface HistorySidebarProps {
  onSelectHistory: (item: HistoryItem) => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function HistorySidebar({ onSelectHistory, isOpen, onClose }: HistorySidebarProps) {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setHistory(getHistory());
    }
  }, [isOpen]);

  // Keep it updated if history changes while open
  useEffect(() => {
    const handleStorage = () => setHistory(getHistory());
    window.addEventListener('storage', handleStorage);
    // Setting up a polling mechanism or custom event to keep sidebar updated
    const interval = setInterval(() => setHistory(getHistory()), 2000);
    return () => {
      window.removeEventListener('storage', handleStorage);
      clearInterval(interval);
    };
  }, []);

  const handleClearClick = () => {
    haptic('medium');
    setIsConfirmingClear(true);
  };

  const confirmClear = () => {
    haptic('heavy');
    clearHistory();
    setHistory([]);
    setIsConfirmingClear(false);
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'scan': return <Camera className="w-4 h-4" />;
      case 'circuit': return <Cpu className="w-4 h-4" />;
      case 'paper': return <FileText className="w-4 h-4" />;
      case 'simple':
      case 'calculus':
      case 'matrix':
      case 'vectors':
      case 'graphing': return <Activity className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Mobile overlay */}
      <div 
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 md:hidden"
        onClick={() => {
           haptic('light');
           onClose();
        }}
      />
      <motion.div 
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="fixed md:static inset-y-0 right-0 z-50 w-72 md:w-72 h-full border-l border-[var(--border-primary)] flex flex-col bg-[var(--bg-primary)] shadow-2xl md:shadow-none shrink-0"
      >
        <div className="p-4 border-b border-[var(--border-primary)] flex justify-between items-start">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Clock className="w-3 h-3 opacity-50" />
              <span className="text-[10px] font-mono uppercase tracking-widest opacity-50">Log Feed</span>
            </div>
            <h2 className="font-serif italic text-lg">History</h2>
          </div>
          <div className="flex items-center gap-2">
            {history.length > 0 && (
              <button 
                onClick={handleClearClick}
                className="text-[10px] font-mono uppercase tracking-widest px-2 py-1 flex items-center gap-1 hover:bg-red-500/10 text-red-500 rounded transition-colors"
                title="Clear All History"
              >
                <Trash2 className="w-3 h-3" />
                Clear All
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <AnimatePresence>
            {history.length > 0 ? (
              history.map((item) => (
                <motion.button
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  key={item.id}
                  onClick={() => {
                    haptic('light');
                    onSelectHistory(item);
                    if (window.innerWidth < 768) {
                      onClose();
                    }
                  }}
                  className="w-full text-left p-3 border border-[var(--border-primary)] bg-[var(--bg-secondary)] hover:bg-[var(--accent-muted)] transition-colors group flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="opacity-50 group-hover:opacity-100 transition-opacity">
                        {getIcon(item.type)}
                      </div>
                      <div className="text-[10px] font-mono uppercase tracking-widest font-bold truncate flex-1">
                        {item.type}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono text-sm truncate w-full">
                    {item.title}
                  </div>
                  {item.solution && (
                    <div className="text-xs opacity-60 truncate w-full">
                      = {item.solution}
                    </div>
                  )}
                  <div className="text-[8px] font-mono uppercase tracking-tighter opacity-40">
                    {new Date(item.timestamp).toLocaleTimeString()}
                  </div>
                </motion.button>
              ))
            ) : (
              <div className="py-10 flex flex-col items-center justify-center opacity-40 text-center">
                <Clock className="w-8 h-8 mb-2" />
                <p className="text-[10px] font-mono uppercase tracking-widest">No history yet</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {isConfirmingClear && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[var(--bg-primary)] border border-[var(--border-primary)] shadow-2xl p-6 w-full max-w-sm flex flex-col gap-4"
            >
              <h3 className="font-serif text-lg">Clear All History?</h3>
              <p className="text-sm opacity-80">This action cannot be undone. All your saved calculations and data will be permanently deleted.</p>
              <div className="flex justify-end gap-3 mt-4">
                <button
                  onClick={() => setIsConfirmingClear(false)}
                  className="px-4 py-2 text-xs font-mono uppercase tracking-widest hover:bg-[var(--bg-secondary)] border border-[var(--border-primary)] transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmClear}
                  className="px-4 py-2 text-xs font-mono uppercase tracking-widest bg-red-500 text-white hover:bg-red-600 transition-colors"
                >
                  Clear All
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
