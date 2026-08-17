import { CalcMode, EngineeringBranch } from '../types';
import { MENU_ITEMS, ENGINEERING_BRANCHES, BRANCH_TOOLS } from '../constants';
import { cn, haptic } from '../lib/utils';
import { motion } from 'motion/react';
import { useState } from 'react';
import { ChevronRight, Briefcase } from 'lucide-react';

import SearchBar from './SearchBar';

interface MobileHomeProps {
  onSelect: (mode: CalcMode) => void;
  activeBranch: EngineeringBranch;
  setBranch: (branch: EngineeringBranch) => void;
}

export default function MobileHome({ onSelect, activeBranch, setBranch }: MobileHomeProps) {
  const [view, setView] = useState<'branches' | 'tools'>('branches');

  const filteredItems = MENU_ITEMS.filter(item => 
    BRANCH_TOOLS[activeBranch].includes(item.id)
  );

  return (
    <div className="flex flex-col gap-4 py-2 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row justify-between items-center md:items-end gap-2 md:gap-4">
        <div className="space-y-1 text-center md:text-left w-full md:w-auto">
          <div className="flex items-center justify-center md:justify-start gap-2">
            <div className="w-1.5 h-1.5 bg-[var(--text-primary)] rounded-full animate-pulse" />
            <span className="text-[9px] font-mono uppercase tracking-widest opacity-50">Operational Protocol</span>
          </div>
          <h1 className="font-serif italic text-2xl">Engineering Companion</h1>
          <p className="text-[9px] font-mono uppercase tracking-widest opacity-40 max-w-sm mx-auto md:mx-0">
            Professional workstation for modern engineers.
          </p>
        </div>
        
        <div className="hidden md:block">
          <SearchBar activeBranch={activeBranch} onSelect={onSelect} />
        </div>
      </div>

      <div className="flex gap-4 border-b border-[var(--border-primary)]/10 pb-2">
        <button 
          onClick={() => setView('branches')}
          className={cn(
            "text-[9px] font-mono uppercase tracking-widest pb-1 px-1 transition-all",
            view === 'branches' ? "border-b-2 border-[var(--text-primary)] opacity-100" : "opacity-40"
          )}
        >
          Specializations
        </button>
        <button 
          onClick={() => setView('tools')}
          className={cn(
            "text-[9px] font-mono uppercase tracking-widest pb-1 px-1 transition-all",
            view === 'tools' ? "border-b-2 border-[var(--text-primary)] opacity-100" : "opacity-40"
          )}
        >
          Active Tools
        </button>
      </div>

      {view === 'branches' ? (
        <div className="grid grid-cols-1 gap-2 pb-16">
          {ENGINEERING_BRANCHES.map((branch, index) => (
            <motion.button
              key={branch.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => {
                haptic('medium');
                setBranch(branch.id as EngineeringBranch);
                setView('tools');
              }}
              className={cn(
                "flex items-center justify-between p-3 border border-[var(--border-primary)] bg-[var(--bg-secondary)] transition-all active:scale-95 text-left",
                activeBranch === branch.id && "ring-1 ring-[var(--text-primary)]"
              )}
            >
              <div className="flex items-center gap-3">
                <Briefcase className="w-4 h-4 opacity-40" />
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-widest font-bold leading-none">{branch.label}</div>
                  <div className="text-[8px] font-mono opacity-40 mt-1 line-clamp-1">{branch.description}</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 opacity-20" />
            </motion.button>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 pb-16">
          {filteredItems.map((item, index) => {
            const isHighlighted = 'highlight' in item && item.highlight;
            return (
              <motion.button
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => {
                  haptic('medium');
                  onSelect(item.id as CalcMode);
                }}
                className={cn(
                  "flex flex-col items-center justify-center gap-2 p-4 border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-center transition-all active:scale-95 h-24",
                  isHighlighted && "bg-[var(--text-primary)] text-[var(--bg-primary)] border-transparent"
                )}
              >
                <item.icon className={cn("w-5 h-5", isHighlighted ? "opacity-100" : "opacity-40")} />
                <span className="text-[9px] font-mono uppercase tracking-widest font-bold leading-tight">
                  {item.label}
                </span>
              </motion.button>
            );
          })}
        </div>
      )}

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-[var(--bg-primary)] via-[var(--bg-primary)] to-[var(--bg-primary)]/0 pointer-events-none z-10">
          <div className="text-[8px] font-mono opacity-30 uppercase tracking-[0.2em] text-center pt-4">
            Engineering Comp. v2.0 / {activeBranch.toUpperCase()} BRANCH
          </div>
      </div>
    </div>
  );
}
