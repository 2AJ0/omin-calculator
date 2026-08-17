import { useState, useRef, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { MENU_ITEMS, BRANCH_TOOLS } from '../constants';
import { CalcMode, EngineeringBranch } from '../types';
import { haptic } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface SearchBarProps {
  activeBranch: EngineeringBranch;
  onSelect: (mode: CalcMode) => void;
  isMobile?: boolean;
}

export default function SearchBar({ activeBranch, onSelect, isMobile = false }: SearchBarProps) {
  const [isOpen, setIsOpen] = useState(!isMobile);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const availableTools = MENU_ITEMS.filter(item => BRANCH_TOOLS[activeBranch].includes(item.id));
  const searchResults = query.trim() === '' 
    ? [] 
    : availableTools.filter(item => item.label.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => {
    if (isOpen && isMobile) {
      inputRef.current?.focus();
    }
  }, [isOpen, isMobile]);

  if (isMobile) {
    return (
      <div className="relative flex items-center justify-end z-50">
        <AnimatePresence>
          {isOpen ? (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: '200px', opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="absolute right-0 flex items-center bg-[var(--bg-primary)] border border-[var(--border-primary)]"
            >
              <Search className="w-4 h-4 ml-2 opacity-50 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tools..."
                className="w-full bg-transparent border-none focus:ring-0 text-sm py-1.5 px-2 font-mono text-[var(--text-primary)] min-w-0 placeholder-[var(--text-primary)] placeholder-opacity-40"
              />
              <button 
                onClick={() => {
                  setIsOpen(false);
                  setQuery('');
                }}
                className="p-1 mx-1 hover:bg-[var(--accent-muted)] rounded-none shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ) : (
            <button
              onClick={() => setIsOpen(true)}
              className="p-2 hover:bg-[var(--accent-muted)] rounded-full transition-colors"
            >
              <Search className="w-5 h-5" />
            </button>
          )}
        </AnimatePresence>
        
        {isOpen && searchResults.length > 0 && (
          <div className="absolute top-full right-0 mt-2 w-[220px] bg-[var(--bg-primary)] border border-[var(--border-primary)] shadow-lg max-h-[300px] overflow-y-auto">
            {searchResults.map(result => (
              <button
                key={result.id}
                onClick={() => {
                  haptic('light');
                  onSelect(result.id as CalcMode);
                  setIsOpen(false);
                  setQuery('');
                }}
                className="w-full flex justify-between items-center px-4 py-3 hover:bg-[var(--accent-muted)] border-b border-[var(--border-primary)]/10 last:border-0 transition-colors"
              >
                <span className="font-mono text-xs uppercase tracking-widest">{result.label}</span>
                <result.icon className="w-4 h-4 opacity-40" />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Desktop/Tablet view
  return (
    <div className="relative w-full max-w-sm ml-6">
      <div className="flex items-center bg-[var(--bg-primary)] border border-[var(--border-primary)]">
        <Search className="w-4 h-4 ml-3 opacity-50" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search modules..."
          className="w-full bg-transparent border-none focus:ring-0 text-sm py-2 px-3 font-mono text-[var(--text-primary)] placeholder-[var(--text-primary)] placeholder-opacity-40"
        />
        {query && (
          <button 
            onClick={() => setQuery('')}
            className="p-1 mr-1 hover:bg-[var(--accent-muted)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      
      {query && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-[var(--bg-primary)] border border-[var(--border-primary)] shadow-lg z-50 max-h-[400px] overflow-y-auto">
          {searchResults.length > 0 ? searchResults.map(result => (
            <button
              key={result.id}
              onClick={() => {
                haptic('light');
                onSelect(result.id as CalcMode);
                setQuery('');
              }}
              className="w-full flex justify-between items-center px-4 py-3 hover:bg-[var(--accent-muted)] border-b border-[var(--border-primary)]/10 last:border-0 transition-colors"
            >
              <span className="font-mono text-[10px] uppercase tracking-widest text-left">{result.label}</span>
              <result.icon className="w-4 h-4 opacity-40 shrink-0 ml-2" />
            </button>
          )) : (
            <div className="px-4 py-3 text-center opacity-50 font-mono text-xs uppercase tracking-widest">
              No results
            </div>
          )}
        </div>
      )}
    </div>
  );
}
