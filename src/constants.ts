import { 
  Calculator, 
  Sigma, 
  Grid3X3, 
  LineChart, 
  Cpu, 
  Table, 
  ArrowRightLeft,
  Binary,
  Camera,
  Layers,
  Clock,
  BookOpen,
  FileCode,
  Ruler,
  ChevronRight,
  FlaskConical
} from 'lucide-react';

export const MENU_ITEMS = [
  { id: 'scan', label: 'Scan / Upload', icon: Camera, highlight: true },
  { id: 'simple', label: 'Scientific', icon: Calculator },
  { id: 'calculus', label: 'Calculus & Analysis', icon: Sigma },
  { id: 'matrix', label: 'Matrix', icon: Grid3X3 },
  { id: 'vectors', label: 'Vectors', icon: ArrowRightLeft },
  { id: 'units', label: 'Unit Converter', icon: Ruler },
  { id: 'distribution', label: 'Distribution', icon: Binary },
  { id: 'spreadsheet', label: 'Spreadsheet', icon: Table },
  { id: 'graphing', label: 'Graphing', icon: LineChart },
  { id: 'circuits', label: 'Circuits', icon: Cpu },
  { id: 'paper', label: 'Paper Solver', icon: Layers },
  { id: 'history', label: 'History', icon: Clock },
  { id: 'study-plan', label: 'Study Plan', icon: BookOpen },
  { id: 'formulas', label: 'Formula Sheet', icon: FileCode },
  { id: 'custom-solver', label: 'My Formulas', icon: BookOpen },
  { id: 'molecule', label: 'Molecule Viewer', icon: FlaskConical },
] as const;

export const ENGINEERING_BRANCHES = [
  { id: 'general', label: 'General Engineering', description: 'All-access engineering suite' },
  { id: 'mechanical', label: 'Mechanical', description: 'Vectors, Dynamics, Thermodynamics' },
  { id: 'electrical', label: 'Electrical', description: 'Circuits, Signal Processing' },
  { id: 'civil', label: 'Civil', description: 'Structural, Materials, Statics' },
  { id: 'computer', label: 'Computer Science', description: 'Data Structures, Algorithms' },
  { id: 'chemical', label: 'Chemical', description: 'Reactions, Thermodynamics' },
] as const;

export const BRANCH_TOOLS: Record<string, string[]> = {
  general: ['scan', 'simple', 'calculus', 'matrix', 'vectors', 'units', 'distribution', 'spreadsheet', 'graphing', 'circuits', 'paper', 'formulas', 'custom-solver', 'history', 'study-plan', 'molecule'],
  mechanical: ['scan', 'simple', 'vectors', 'calculus', 'units', 'spreadsheet', 'graphing', 'formulas', 'history'],
  electrical: ['scan', 'circuits', 'matrix', 'calculus', 'units', 'spreadsheet', 'formulas'],
  civil: ['scan', 'matrix', 'vectors', 'calculus', 'units', 'distribution', 'spreadsheet', 'formulas'],
  computer: ['scan', 'distribution', 'matrix', 'calculus', 'spreadsheet', 'graphing', 'formulas'],
  chemical: ['scan', 'simple', 'calculus', 'units', 'spreadsheet', 'graphing', 'formulas', 'molecule'],
};
