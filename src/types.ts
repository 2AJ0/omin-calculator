export type EngineeringBranch = 
  | 'general'
  | 'electrical'
  | 'mechanical'
  | 'civil'
  | 'computer'
  | 'chemical';

export type CalcMode = 
  | 'home'
  | 'simple' 
  | 'calculus' 
  | 'distribution' 
  | 'spreadsheet' 
  | 'vectors' 
  | 'matrix' 
  | 'graphing' 
  | 'circuits'
  | 'scan'
  | 'paper'
  | 'history'
  | 'study-plan'
  | 'formulas'
  | 'custom-solver'
  | 'units'
  | 'molecule';

export type AngleUnit = 'rad' | 'deg';

export interface Settings {
  angleUnit: AngleUnit;
  theme: 'light' | 'dark';
  graphGrid: 'solid' | 'dashed' | 'none';
  moleculeView: '2d' | '3d';
}

export interface CalculationResult {
  input: string;
  output: string;
  steps?: string;
}
