import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Settings as SettingsIcon, Sun, Moon } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { haptic } from '../lib/utils';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { settings, updateSettings } = useSettings();

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-[var(--bg-primary)] border border-[var(--border-primary)] w-full max-w-md overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-6 border-b border-[var(--border-primary)]">
              <div className="flex items-center gap-3">
                <SettingsIcon className="w-5 h-5" />
                <h2 className="font-serif italic text-2xl">Calculator Settings</h2>
              </div>
              <button 
                onClick={() => {
                  haptic('light');
                  onClose();
                }}
                className="p-2 hover:bg-[var(--accent-muted)] transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-8 space-y-8">
              {/* Appearance Section */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-mono uppercase tracking-widest opacity-60">Appearance</label>
                  <p className="text-[10px] font-mono opacity-40">{settings.theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</p>
                </div>
                <div className="flex bg-[var(--accent-muted)] p-1 border border-[var(--border-primary)]">
                  <button
                    onClick={() => {
                      haptic('medium');
                      updateSettings({ theme: 'light' });
                    }}
                    className={`flex-1 py-3 text-[10px] font-mono uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${
                      settings.theme === 'light' 
                        ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] shadow-sm' 
                        : 'hover:bg-[var(--accent-muted)]'
                    }`}
                  >
                    <Sun className="w-3 h-3" />
                    Light
                  </button>
                  <button
                    onClick={() => {
                      haptic('medium');
                      updateSettings({ theme: 'dark' });
                    }}
                    className={`flex-1 py-3 text-[10px] font-mono uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${
                      settings.theme === 'dark' 
                        ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] shadow-sm' 
                        : 'hover:bg-[var(--accent-muted)]'
                    }`}
                  >
                    <Moon className="w-3 h-3" />
                    Dark
                  </button>
                </div>
              </div>

              {/* Angle Units Section */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-mono uppercase tracking-widest opacity-60">Angle Units</label>
                  <p className="text-[10px] font-mono opacity-40">{settings.angleUnit === 'deg' ? 'Degrees' : 'Radians'}</p>
                </div>
                <div className="flex bg-[var(--accent-muted)] p-1 border border-[var(--border-primary)]">
                  <button
                    onClick={() => {
                      haptic('medium');
                      updateSettings({ angleUnit: 'rad' });
                    }}
                    className={`flex-1 py-3 text-[10px] font-mono uppercase tracking-widest transition-all ${
                      settings.angleUnit === 'rad' 
                        ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] shadow-sm' 
                        : 'hover:bg-[var(--accent-muted)]'
                    }`}
                  >
                    Radians (π)
                  </button>
                  <button
                    onClick={() => {
                      haptic('medium');
                      updateSettings({ angleUnit: 'deg' });
                    }}
                    className={`flex-1 py-3 text-[10px] font-mono uppercase tracking-widest transition-all ${
                      settings.angleUnit === 'deg' 
                        ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] shadow-sm' 
                        : 'hover:bg-[var(--accent-muted)]'
                    }`}
                  >
                    Degrees (°)
                  </button>
                </div>
              </div>

              {/* Graph Grid Section */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-mono uppercase tracking-widest opacity-60">Graph Grid Style</label>
                  <p className="text-[10px] font-mono opacity-40 capitalize">{settings.graphGrid}</p>
                </div>
                <div className="flex bg-[var(--accent-muted)] p-1 border border-[var(--border-primary)]">
                  {['solid', 'dashed', 'none'].map((style) => (
                    <button
                      key={style}
                      onClick={() => {
                        haptic('medium');
                        updateSettings({ graphGrid: style as 'solid'|'dashed'|'none' });
                      }}
                      className={`flex-1 py-3 text-[10px] font-mono uppercase tracking-widest transition-all ${
                        settings.graphGrid === style 
                          ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] shadow-sm' 
                          : 'hover:bg-[var(--accent-muted)]'
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              {/* Molecule View Section */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-mono uppercase tracking-widest opacity-60">Molecule View</label>
                  <p className="text-[10px] font-mono opacity-40 capitalize">{settings.moleculeView}</p>
                </div>
                <div className="flex bg-[var(--accent-muted)] p-1 border border-[var(--border-primary)]">
                  <button
                    onClick={() => {
                      haptic('medium');
                      updateSettings({ moleculeView: '2d' });
                    }}
                    className={`flex-1 py-3 text-[10px] font-mono uppercase tracking-widest transition-all ${
                      settings.moleculeView === '2d' 
                        ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] shadow-sm' 
                        : 'hover:bg-[var(--accent-muted)]'
                    }`}
                  >
                    2D
                  </button>
                  <button
                    onClick={() => {
                      haptic('medium');
                      updateSettings({ moleculeView: '3d' });
                    }}
                    className={`flex-1 py-3 text-[10px] font-mono uppercase tracking-widest transition-all ${
                      settings.moleculeView === '3d' 
                        ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] shadow-sm' 
                        : 'hover:bg-[var(--accent-muted)]'
                    }`}
                  >
                    3D
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--border-primary)] opacity-20">
                <p className="text-[8px] font-mono uppercase tracking-tighter text-center">
                  Engineering Companion v2.0 • Session Persistence: Active
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
