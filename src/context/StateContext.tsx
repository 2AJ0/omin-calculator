import React, { createContext, useContext, useState, ReactNode } from 'react';
import { FunctionEntry } from '../components/modes/GraphingCalc';

interface AppState {
  graphing: {
    functions: FunctionEntry[];
    range: { min: number; max: number; step: number };
    is3D: boolean;
  };
  molecule: {
    query: string;
    cid: number | null;
    moleculeName: string;
  };
  updateGraphingState: (state: Partial<AppState['graphing']>) => void;
  updateMoleculeState: (state: Partial<AppState['molecule']>) => void;
}

const defaultFunctions = [{ id: '1', expression: 'x^2+y^2=25', color: 'var(--text-primary)', visible: true }];

const StateContext = createContext<AppState | undefined>(undefined);

export function StateProvider({ children }: { children: ReactNode }) {
  const [graphing, setGraphing] = useState<AppState['graphing']>({
    functions: defaultFunctions,
    range: { min: -10, max: 10, step: 0.1 },
    is3D: false,
  });

  const [molecule, setMolecule] = useState<AppState['molecule']>({
    query: '',
    cid: null,
    moleculeName: '',
  });

  const updateGraphingState = (state: Partial<AppState['graphing']>) => {
    setGraphing((prev) => ({ ...prev, ...state }));
  };

  const updateMoleculeState = (state: Partial<AppState['molecule']>) => {
    setMolecule((prev) => ({ ...prev, ...state }));
  };

  return (
    <StateContext.Provider value={{ graphing, molecule, updateGraphingState, updateMoleculeState }}>
      {children}
    </StateContext.Provider>
  );
}

export function useAppState() {
  const context = useContext(StateContext);
  if (context === undefined) {
    throw new Error('useAppState must be used within a StateProvider');
  }
  return context;
}
