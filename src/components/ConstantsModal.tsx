import React, { useState } from 'react';
import { Search, X, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ConstantItem {
  name: string;
  value: string;
  label: string;
  symbol?: string;
  description: string;
}

interface ConstantSection {
  section: string;
  items: ConstantItem[];
}

const CONSTANTS_DATA: ConstantSection[] = [
  {
    section: 'Mathematical',
    items: [
      { name: 'pi', value: 'π', label: 'Pi', symbol: 'π', description: 'Ratio of circle circumference to diameter' },
      { name: 'e', value: 'e', label: 'Euler\'s Number', symbol: 'e', description: 'Base of natural logarithms' },
      { name: 'phi', value: 'φ', label: 'Golden Ratio', symbol: 'φ', description: 'Limit of ratio of consecutive Fibonacci numbers' },
      { name: 'tau', value: 'τ', label: 'Tau', symbol: 'τ', description: 'Full circle constant (2π)' },
      { name: 'sqrt2', value: 'sqrt(2)', label: 'Pythagoras\' Constant', symbol: '√2', description: 'Square root of 2' },
    ]
  },
  {
    section: 'Universal Physics',
    items: [
      { name: 'c', value: '299792458', label: 'Speed of Light', symbol: 'c', description: 'Speed of light in vacuum (m/s)' },
      { name: 'G', value: '6.67430e-11', label: 'Gravitational Constant', symbol: 'G', description: 'Universal gravitational constant (m³⋅kg⁻¹⋅s⁻²)' },
      { name: 'h', value: '6.62607015e-34', label: 'Planck\'s Constant', symbol: 'h', description: 'Quantum of action (J⋅s)' },
      { name: 'hbar', value: '1.054571817e-34', label: 'Reduced Planck Constant', symbol: 'ħ', description: 'h / 2π (J⋅s)' },
      { name: 'kB', value: '1.380649e-23', label: 'Boltzmann Constant', symbol: 'k_B', description: 'Relates temperature to energy (J/K)' },
    ]
  },
  {
    section: 'Electromagnetic',
    items: [
      { name: 'eps0', value: '8.8541878128e-12', label: 'Vacuum Permittivity', symbol: 'ε₀', description: 'Permittivity of free space (F/m)' },
      { name: 'mu0', value: '1.25663706212e-6', label: 'Vacuum Permeability', symbol: 'μ₀', description: 'Magnetic constant (N/A²)' },
      { name: 'e', value: '1.602176634e-19', label: 'Elementary Charge', symbol: 'q_e', description: 'Electric charge of a single proton (C)' },
      { name: 'Ke', value: '8.9875517923e9', label: 'Coulomb Constant', symbol: 'k_e', description: 'Electrostatic constant (N⋅m²/C²)' },
    ]
  },
  {
    section: 'Atomic & Nuclear',
    items: [
      { name: 'me', value: '9.1093837015e-31', label: 'Electron Mass', symbol: 'm_e', description: 'Rest mass of an electron (kg)' },
      { name: 'mp', value: '1.67262192369e-27', label: 'Proton Mass', symbol: 'm_p', description: 'Rest mass of a proton (kg)' },
      { name: 'mn', value: '1.67492749804e-27', label: 'Neutron Mass', symbol: 'm_n', description: 'Rest mass of a neutron (kg)' },
      { name: 'u', value: '1.66053906660e-27', label: 'Atomic Mass Unit', symbol: 'u', description: 'One twelfth of carbon-12 mass (kg)' },
      { name: 'NA', value: '6.02214076e23', label: 'Avogadro Constant', symbol: 'N_A', description: 'Number of particles in one mole (mol⁻¹)' },
    ]
  }
];

interface ConstantsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (value: string) => void;
}

export default function ConstantsModal({ isOpen, onClose, onSelect }: ConstantsModalProps) {
  const [search, setSearch] = useState('');

  const filteredData = CONSTANTS_DATA.map(section => ({
    ...section,
    items: section.items.filter(item => 
      item.label.toLowerCase().includes(search.toLowerCase()) ||
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.symbol?.toLowerCase().includes(search.toLowerCase())
    )
  })).filter(section => section.items.length > 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#141414]/60 backdrop-blur-sm"
          />
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-2xl bg-[#E4E3E0] border border-[#141414] overflow-hidden flex flex-col max-h-[80vh]"
          >
            {/* Header */}
            <div className="p-6 border-b border-[#141414] flex justify-between items-center bg-white">
              <div>
                <h3 className="font-serif italic text-2xl">Mathematical & Physical Constants</h3>
                <p className="text-[10px] font-mono uppercase tracking-widest opacity-40 mt-1">Select a value to insert into your expression</p>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-[#141414]/5 transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Search */}
            <div className="p-4 border-b border-[#141414] bg-[#141414]/5">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 opacity-30" />
                <input 
                  type="text"
                  placeholder="Search constants (name, symbol, or property)..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-white border border-[#141414] py-3 pl-10 pr-4 font-mono text-sm focus:ring-2 focus:ring-[#141414]/10"
                />
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              {filteredData.length > 0 ? (
                filteredData.map((section, idx) => (
                  <div key={idx} className="space-y-4">
                    <h4 className="text-[12px] font-mono uppercase tracking-widest font-black border-b border-[#141414] pb-2">{section.section}</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {section.items.map((item, i) => (
                        <button
                          key={i}
                          onClick={() => {
                            onSelect(item.value);
                            onClose();
                          }}
                          className="flex flex-col p-4 bg-white border border-[#141414]/10 hover:border-[#141414] hover:shadow-[4px_4px_0px_0px_rgba(20,20,20,1)] transition-all text-left group"
                        >
                          <div className="flex justify-between items-start mb-1">
                            <span className="font-serif italic text-lg">{item.label}</span>
                            <span className="font-mono text-xs opacity-40 group-hover:opacity-100">{item.symbol}</span>
                          </div>
                          <p className="text-[10px] font-mono opacity-50 mb-2">{item.description}</p>
                          <div className="text-[10px] font-mono bg-[#141414]/5 p-1 truncate group-hover:bg-[#141414] group-hover:text-white transition-colors">
                            {item.value}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-20 opacity-30">
                  <Info className="w-12 h-12 mb-4" />
                  <p className="font-mono uppercase tracking-widest text-sm">No constants found for "{search}"</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-[#141414] bg-white text-[9px] font-mono uppercase tracking-widest opacity-40 text-center">
              Scientific computing core engine • High precision data
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
