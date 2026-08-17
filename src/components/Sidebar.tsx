import { 
  X,
  ChevronDown
} from 'lucide-react';
import { CalcMode, EngineeringBranch } from '../types';
import { cn, haptic } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { MENU_ITEMS, ENGINEERING_BRANCHES, BRANCH_TOOLS } from '../constants';
import { useState } from 'react';

interface SidebarProps {
  currentMode: CalcMode;
  activeBranch: EngineeringBranch;
  setBranch: (branch: EngineeringBranch) => void;
  setMode: (mode: CalcMode) => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ currentMode, activeBranch, setBranch, setMode, isOpen, onClose }: SidebarProps) {
  const [isBranchMenuOpen, setIsBranchMenuOpen] = useState(false);

  const filteredItems = MENU_ITEMS.filter(item => 
    BRANCH_TOOLS[activeBranch].includes(item.id)
  );

  const activeBranchLabel = ENGINEERING_BRANCHES.find(b => b.id === activeBranch)?.label;

  const content = (
    <div className="w-64 h-full border-r border-[var(--border-primary)] flex flex-col bg-[var(--bg-primary)] shadow-2xl md:shadow-none">
      <div className="p-6 border-b border-[var(--border-primary)] space-y-4">
        <div className="flex justify-between items-start">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 bg-[var(--text-primary)] rounded-full animate-pulse" />
              <span className="text-[10px] font-mono uppercase tracking-widest opacity-50">Operational</span>
            </div>
            <h2 className="font-serif italic text-xl">Modules</h2>
          </div>
          <button 
            onClick={() => {
              haptic('light');
              onClose();
            }}
            className="md:hidden p-2 -mr-2 hover:bg-[var(--accent-muted)] rounded-full"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative">
          <button
            onClick={() => setIsBranchMenuOpen(!isBranchMenuOpen)}
            className="w-full flex items-center justify-between px-3 py-2 border border-[var(--border-primary)] bg-[var(--bg-secondary)] hover:bg-[var(--accent-muted)] transition-colors"
          >
            <div className="text-left">
              <div className="text-[8px] font-mono uppercase opacity-40">Engineering Branch</div>
              <div className="text-[10px] font-mono uppercase tracking-widest font-bold">{activeBranchLabel}</div>
            </div>
            <ChevronDown className={cn("w-3 h-3 transition-transform", isBranchMenuOpen && "rotate-180")} />
          </button>

          <AnimatePresence>
            {isBranchMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute top-full left-0 right-0 z-20 mt-1 bg-[var(--bg-primary)] border border-[var(--border-primary)] shadow-xl overflow-hidden"
              >
                {ENGINEERING_BRANCHES.map(branch => (
                  <button
                    key={branch.id}
                    onClick={() => {
                      haptic('medium');
                      setBranch(branch.id as EngineeringBranch);
                      setIsBranchMenuOpen(false);
                    }}
                    className={cn(
                      "w-full text-left px-4 py-3 hover:bg-[var(--accent-muted)] transition-colors border-b last:border-0 border-[var(--border-primary)]/10",
                      activeBranch === branch.id && "bg-[var(--accent-muted)]"
                    )}
                  >
                    <div className="text-[10px] font-mono uppercase tracking-widest font-bold">{branch.label}</div>
                    <div className="text-[8px] font-mono opacity-40 mt-0.5">{branch.description}</div>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      
      <nav className="flex-1 py-4 overflow-y-auto">
        {filteredItems.map((item) => {
          const isHighlighted = 'highlight' in item && item.highlight;
          return (
            <button
              key={item.id}
              onClick={() => {
                haptic('light');
                setMode(item.id as CalcMode);
              }}
              className={cn(
                "w-full flex items-center gap-4 px-6 py-3 text-left transition-all group relative",
                currentMode === item.id 
                  ? "bg-[var(--text-primary)] text-[var(--bg-primary)]" 
                  : "hover:bg-[var(--accent-muted)]",
                isHighlighted && currentMode !== item.id && "bg-[var(--accent-muted)] border-y border-[var(--border-primary)]/10 my-1"
              )}
            >
              {isHighlighted && currentMode !== item.id && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-[var(--text-primary)]/40" />
              )}
              <item.icon className={cn(
              "w-4 h-4 transition-transform group-hover:scale-110",
              currentMode === item.id ? "opacity-100" : "opacity-40"
            )} />
            <span className={cn(
              "text-xs font-mono uppercase tracking-widest",
              currentMode === item.id ? "opacity-100" : "opacity-60"
            )}>
              {item.label}
            </span>
          </button>
        );
      })}
      </nav>

      <div className="p-6 border-t border-[var(--border-primary)] text-[9px] font-mono opacity-50 uppercase leading-relaxed">
        Engineering Companion v2.0<br />
        Professional Branch Workstation<br />
        Powered by AI
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden md:block h-full">
        {content}
      </div>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 md:hidden"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 z-50 md:hidden"
            >
              {content}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
