import React, { useState } from 'react';
import { Search, X, Info, Ruler } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface UnitItem {
  id: string;
  name: string;
  label: string;
  symbol: string;
  description: string;
}

interface UnitSection {
  category: string;
  items: UnitItem[];
}

const UNITS_DATA: UnitSection[] = [
  {
    category: 'Length',
    items: [
      { id: 'm', name: 'meter', label: 'Meter', symbol: 'm', description: 'SI unit of length' },
      { id: 'cm', name: 'centimeter', label: 'Centimeter', symbol: 'cm', description: '0.01 meters' },
      { id: 'mm', name: 'millimeter', label: 'Millimeter', symbol: 'mm', description: '0.001 meters' },
      { id: 'km', name: 'kilometer', label: 'Kilometer', symbol: 'km', description: '1000 meters' },
      { id: 'inch', name: 'inch', label: 'Inch', symbol: 'in', description: '2.54 centimeters' },
      { id: 'ft', name: 'foot', label: 'Foot', symbol: 'ft', description: '12 inches' },
      { id: 'yd', name: 'yard', label: 'Yard', symbol: 'yd', description: '3 feet' },
      { id: 'mi', name: 'mile', label: 'Mile', symbol: 'mi', description: '1.609 kilometers' },
    ]
  },
  {
    category: 'Mass / Weight',
    items: [
      { id: 'g', name: 'gram', label: 'Gram', symbol: 'g', description: 'SI unit of mass' },
      { id: 'kg', name: 'kilogram', label: 'Kilogram', symbol: 'kg', description: '1000 grams' },
      { id: 'mg', name: 'milligram', label: 'Milligram', symbol: 'mg', description: '0.001 grams' },
      { id: 'lb', name: 'pound', label: 'Pound', symbol: 'lb', description: '0.453 kilograms' },
      { id: 'oz', name: 'ounce', label: 'Ounce', symbol: 'oz', description: '28.35 grams' },
      { id: 'ton', name: 'ton', label: 'Ton', symbol: 'ton', description: '907.18 kilograms' },
    ]
  },
  {
    category: 'Data / Digital',
    items: [
      { id: 'bit', name: 'bit', label: 'Bit', symbol: 'b', description: 'Basic unit of information' },
      { id: 'byte', name: 'byte', label: 'Byte', symbol: 'B', description: '8 bits' },
      { id: 'kb', name: 'kilobyte', label: 'Kilobyte', symbol: 'KB', description: '1000 bytes' },
      { id: 'mb', name: 'megabyte', label: 'Megabyte', symbol: 'MB', description: '1000 kilobytes' },
      { id: 'gb', name: 'gigabyte', label: 'Gigabyte', symbol: 'GB', description: '1000 megabytes' },
      { id: 'tb', name: 'terabyte', label: 'Terabyte', symbol: 'TB', description: '1000 gigabytes' },
    ]
  },
  {
    category: 'Energy & Power',
    items: [
      { id: 'J', name: 'joule', label: 'Joule', symbol: 'J', description: 'SI unit of energy' },
      { id: 'cal', name: 'calorie', label: 'Calorie', symbol: 'cal', description: '4.184 joules' },
      { id: 'W', name: 'watt', label: 'Watt', symbol: 'W', description: 'SI unit of power' },
      { id: 'hp', name: 'horsepower', label: 'Horsepower', symbol: 'hp', description: '745.7 watts' },
    ]
  }
];

interface UnitsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (value: string) => void;
}

export default function UnitsModal({ isOpen, onClose, onSelect }: UnitsModalProps) {
  const [search, setSearch] = useState('');

  const filteredData = UNITS_DATA.map(section => ({
    ...section,
    items: section.items.filter(item => 
      item.label.toLowerCase().includes(search.toLowerCase()) ||
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.id.toLowerCase().includes(search.toLowerCase())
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
                <h3 className="font-serif italic text-2xl">Units Gallery</h3>
                <p className="text-[10px] font-mono uppercase tracking-widest opacity-40 mt-1">Append units for dimensional calculations</p>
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
                  placeholder="Search units (e.g. meter, kg, bit)..."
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
                    <h4 className="text-[12px] font-mono uppercase tracking-widest font-black border-b border-[#141414] pb-2">{section.category}</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                       {section.items.map((item, i) => (
                         <button
                           key={i}
                           onClick={() => {
                             onSelect(` ${item.id}`);
                             onClose();
                           }}
                           className="flex flex-col p-3 bg-white border border-[#141414]/10 hover:border-[#141414] hover:shadow-[2px_2px_0px_0px_rgba(20,20,20,1)] transition-all text-left"
                         >
                            <span className="font-serif italic text-xs mb-1">{item.label}</span>
                            <span className="font-mono text-[10px] opacity-40">{item.symbol}</span>
                         </button>
                       ))}
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-20 opacity-30">
                  <Info className="w-12 h-12 mb-4" />
                  <p className="font-mono uppercase tracking-widest text-sm">No units found</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-[#141414] bg-white text-[9px] font-mono uppercase tracking-widest opacity-40 text-center">
              Dimensional analysis powered by math.js
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
