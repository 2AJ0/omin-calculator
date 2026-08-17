import { useState, useEffect } from 'react';
import * as math from 'mathjs';
import { RefreshCcw, HelpCircle } from 'lucide-react';
import { haptic } from '../../lib/utils';

type UnitCategory = 'length' | 'mass' | 'temperature' | 'volume' | 'area' | 'speed' | 'time' | 'energy' | 'pressure' | 'force' | 'angle' | 'power' | 'data' | 'fuel' | 'concentration';

const CATEGORIES: { value: UnitCategory; label: string }[] = [
  { value: 'length', label: 'Length' },
  { value: 'mass', label: 'Mass' },
  { value: 'temperature', label: 'Temperature' },
  { value: 'volume', label: 'Volume' },
  { value: 'area', label: 'Area' },
  { value: 'speed', label: 'Speed' },
  { value: 'time', label: 'Time' },
  { value: 'energy', label: 'Energy' },
  { value: 'pressure', label: 'Pressure' },
  { value: 'force', label: 'Force' },
  { value: 'angle', label: 'Angle' },
  { value: 'power', label: 'Power' },
  { value: 'data', label: 'Digital Data' },
  { value: 'fuel', label: 'Fuel Economy' },
  { value: 'concentration', label: 'Concentration (Chem)' },
];

const UNITS: Record<UnitCategory, string[]> = {
  length: ['meter', 'centimeter', 'millimeter', 'kilometer', 'inch', 'foot', 'yard', 'mile', 'nanometer', 'micrometer'],
  mass: ['gram', 'kilogram', 'milligram', 'tonne', 'ounce', 'pound', 'ton'],
  temperature: ['celsius', 'fahrenheit', 'kelvin'],
  volume: ['liter', 'milliliter', 'cubicmeter', 'gallon', 'quart', 'pint', 'cup', 'fluidounce'],
  area: ['squaremeter', 'squarekilometer', 'squaremile', 'acre', 'hectare'],
  speed: ['meters/second', 'kilometers/hour', 'miles/hour', 'knot'],
  time: ['second', 'millisecond', 'minute', 'hour', 'day', 'week', 'month', 'year'],
  energy: ['joule', 'kilojoule', 'calorie', 'kilocalorie', 'watt hour', 'kilowatt hour', 'electronvolt'],
  pressure: ['pascal', 'bar', 'psi', 'atmosphere', 'torr'],
  force: ['newton', 'dyne', 'poundforce'],
  angle: ['rad', 'deg', 'grad', 'arcmin', 'arcsec'],
  power: ['watt', 'milliwatt', 'kilowatt', 'megawatt', 'horsepower'],
  data: ['bit', 'byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte', 'petabyte'],
  fuel: ['mpg', 'km/liter', 'l/100km'],
  concentration: ['mol/L (M)', 'mmol/L (mM)', 'µmol/L (µM)', 'g/L', 'mg/L (ppm)', 'µg/L (ppb)'],
};

export default function UnitConverter() {
  const [category, setCategory] = useState<UnitCategory>('length');
  const [fromUnit, setFromUnit] = useState('');
  const [toUnit, setToUnit] = useState('');
  const [fromValue, setFromValue] = useState('1');
  const [toValue, setToValue] = useState<string>('');
  const [molarMass, setMolarMass] = useState<string>('58.44'); // Default roughly NaCl

  useEffect(() => {
    const units = UNITS[category];
    setFromUnit(units[0]);
    setToUnit(units[1] || units[0]);
  }, [category]);

  useEffect(() => {
    convert();
  }, [fromValue, fromUnit, toUnit, molarMass, category]);

  const convert = () => {
    if (!fromValue || isNaN(parseFloat(fromValue))) {
      setToValue('');
      return;
    }

    try {
      const value = parseFloat(fromValue);
      let result: number;

      if (category === 'temperature') {
        const from = math.unit(value, fromUnit);
        result = from.toNumber(toUnit);
      } else if (category === 'concentration') {
        const mm = parseFloat(molarMass) || 1;
        // 1. Convert everything to mol/L first
        let inMolesPerLiter = value;
        if (fromUnit === 'mmol/L (mM)') inMolesPerLiter = value * 1e-3;
        else if (fromUnit === 'µmol/L (µM)') inMolesPerLiter = value * 1e-6;
        else if (fromUnit === 'g/L') inMolesPerLiter = value / mm;
        else if (fromUnit === 'mg/L (ppm)') inMolesPerLiter = (value * 1e-3) / mm;
        else if (fromUnit === 'µg/L (ppb)') inMolesPerLiter = (value * 1e-6) / mm;

        // 2. Convert from mol/L to target
        if (toUnit === 'mol/L (M)') result = inMolesPerLiter;
        else if (toUnit === 'mmol/L (mM)') result = inMolesPerLiter * 1e3;
        else if (toUnit === 'µmol/L (µM)') result = inMolesPerLiter * 1e6;
        else if (toUnit === 'g/L') result = inMolesPerLiter * mm;
        else if (toUnit === 'mg/L (ppm)') result = inMolesPerLiter * mm * 1e3;
        else if (toUnit === 'µg/L (ppb)') result = inMolesPerLiter * mm * 1e6;
        else result = 0;
      } else if (category === 'fuel') {
        let inKmPerLiter = value;
        if (fromUnit === 'mpg') inKmPerLiter = value * 0.425143707;
        else if (fromUnit === 'l/100km') inKmPerLiter = value === 0 ? 0 : 100 / value;

        if (toUnit === 'km/liter') result = inKmPerLiter;
        else if (toUnit === 'mpg') result = inKmPerLiter / 0.425143707;
        else if (toUnit === 'l/100km') result = inKmPerLiter === 0 ? 0 : 100 / inKmPerLiter;
        else result = 0;
      } else {
        result = math.evaluate(`${value} ${fromUnit} to ${toUnit}`).toNumber();
      }

      setToValue(math.format(result, { precision: 10 }).toString());
    } catch (err) {
      setToValue(''); // Clear instead of "Error" so it's transparent to the user
    }
  };

  const swapUnits = () => {
    haptic('light');
    setFromUnit(toUnit);
    setToUnit(fromUnit);
    setFromValue(toValue === 'Error' ? '1' : toValue);
  };

  return (
    <div className="space-y-6 text-[var(--text-primary)]">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.value}
            onClick={() => {
              haptic('light');
              setCategory(cat.value);
            }}
            className={`p-3 border border-[var(--border-primary)] text-[10px] font-mono uppercase tracking-widest transition-colors ${
              category === cat.value ? 'bg-[var(--text-primary)] text-[var(--bg-primary)]' : 'hover:bg-[var(--accent-muted)]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="border border-[var(--border-primary)] p-6 bg-[var(--bg-secondary)] shadow-[4px_4px_0px_0px_var(--border-primary)]">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-8 items-center">
          <div className="space-y-4">
            <div className="text-[10px] font-mono uppercase tracking-widest opacity-40">From</div>
            <select
              value={fromUnit}
              onChange={(e) => setFromUnit(e.target.value)}
              className="w-full text-xl font-mono bg-transparent border-none focus:ring-0 p-0 mb-4 cursor-pointer text-[var(--text-primary)]"
            >
              {UNITS[category].map((unit) => (
                <option key={unit} value={unit} className="bg-[var(--bg-primary)] text-[var(--text-primary)]">
                  {unit.replace(/([A-Z])/g, ' $1').toLowerCase()}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={fromValue}
              onChange={(e) => {
                const val = e.target.value;
                if (val.length > 20) return;
                setFromValue(val);
              }}
              className="w-full text-3xl font-mono bg-[var(--accent-muted)] border-none focus:ring-0 p-4 text-[var(--text-primary)]"
              placeholder="Enter value"
            />
            {category === 'concentration' && (
              <div className="mt-4 pt-4 border-t border-[var(--border-primary)]/20">
                 <div className="text-[10px] font-mono uppercase tracking-widest opacity-40 mb-2">Molar Mass (g/mol)</div>
                 <input
                    type="number"
                    value={molarMass}
                    onChange={(e) => setMolarMass(e.target.value)}
                    className="w-full text-xl font-mono bg-[var(--accent-muted)] border-none focus:ring-0 p-2 text-[var(--text-primary)]"
                    placeholder="e.g. 58.44"
                  />
              </div>
            )}
          </div>

          <button
            onClick={swapUnits}
            className="p-4 border border-[var(--border-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] transition-colors md:mt-8"
          >
            <RefreshCcw className="w-6 h-6" />
          </button>

          <div className="space-y-4">
            <div className="text-[10px] font-mono uppercase tracking-widest opacity-40">To</div>
            <select
              value={toUnit}
              onChange={(e) => setToUnit(e.target.value)}
              className="w-full text-xl font-mono bg-transparent border-none focus:ring-0 p-0 mb-4 cursor-pointer text-right text-[var(--text-primary)]"
            >
              {UNITS[category].map((unit) => (
                <option key={unit} value={unit} className="bg-[var(--bg-primary)] text-[var(--text-primary)]">
                  {unit.replace(/([A-Z])/g, ' $1').toLowerCase()}
                </option>
              ))}
            </select>
            <div className="w-full text-3xl font-mono bg-[var(--text-primary)] text-[var(--bg-primary)] p-4 text-right overflow-hidden truncate">
              {toValue || '0'}
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 border border-[var(--border-primary)] bg-[var(--accent-muted)] text-[10px] font-mono uppercase tracking-widest flex items-center gap-2 text-[var(--text-primary)]">
        <HelpCircle className="w-4 h-4 opacity-40" />
        <span>Select a category above, then choose your units and enter a value.</span>
      </div>
    </div>
  );
}
