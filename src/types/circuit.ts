export type ComponentType = 'RESISTOR' | 'BATTERY' | 'LED' | 'SWITCH' | 'CAPACITOR' | 'GROUND';

export interface Terminal {
  id: string;
  x: number;
  y: number;
  type: 'input' | 'output' | 'both';
}

export interface CircuitComponent {
  id: string;
  type: ComponentType;
  x: number;
  y: number;
  rotation: number;
  value: number; // Ohms, Volts, etc.
  label: string;
  state?: boolean; // For switches
}

export interface Wire {
  id: string;
  points: number[]; // [x1, y1, x2, y2, ...]
  fromTerminal?: string;
  toTerminal?: string;
}

export interface Point {
  x: number;
  y: number;
}
