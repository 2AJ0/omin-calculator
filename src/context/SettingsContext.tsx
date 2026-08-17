import React, { createContext, useContext, useState, useEffect } from 'react';
import { AngleUnit, Settings } from '../types';

interface SettingsContextType {
  settings: Settings;
  updateSettings: (updates: Partial<Settings>) => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => {
    const saved = localStorage.getItem('omni-calc-settings');
    const parsed = saved ? JSON.parse(saved) : {};
    return {
      angleUnit: parsed.angleUnit || 'rad',
      theme: parsed.theme || 'light',
      graphGrid: parsed.graphGrid || 'dashed',
      moleculeView: parsed.moleculeView || '2d'
    };
  });

  useEffect(() => {
    localStorage.setItem('omni-calc-settings', JSON.stringify(settings));
  }, [settings]);

  const updateSettings = (updates: Partial<Settings>) => {
    setSettings(prev => ({ ...prev, ...updates }));
  };

  return (
    <SettingsContext.Provider value={{ settings, updateSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
