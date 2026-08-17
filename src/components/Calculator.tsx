import { useState, useEffect } from 'react';
import { CalcMode } from '../types';
import SimpleCalc from './modes/SimpleCalc';
import CalculusCalc from './modes/CalculusCalc';
import MatrixCalc from './modes/MatrixCalc';
import VectorCalc from './modes/VectorCalc';
import GraphingCalc from './modes/GraphingCalc';
import CircuitCalc from './modes/CircuitCalc';
import SpreadsheetCalc from './modes/SpreadsheetCalc';
import DistributionCalc from './modes/DistributionCalc';
import ScanMode from './modes/ScanMode';
import PaperSolver from './modes/PaperSolver';
import HistoryMode from './modes/HistoryMode';
import StudyPlanMode from './modes/StudyPlanMode';
import FormulaSheetMode from './modes/FormulaSheetMode';
import UnitConverter from './modes/UnitConverter';
import CustomFormulaSolver from './modes/CustomFormulaSolver';
import MoleculeViewerMode from './modes/MoleculeViewerMode';
import ImageInput from './ImageInput';
import { recognizeEquationFromImage, getStepByStepSolution } from '../services/gemini';
import { HelpCircle, Camera, Loader2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface CalculatorProps {
  mode: CalcMode;
  onModeChange: (mode: CalcMode) => void;
  onPlot?: (equation: string) => void;
  initialGraphInput?: string | null;
  initialValue?: string | null;
  initialState?: any;
}

export default function Calculator({ mode, onModeChange, onPlot, initialGraphInput, initialValue, initialState }: CalculatorProps) {
  const [showImageInput, setShowImageInput] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recognizedEquation, setRecognizedEquation] = useState<string | null>(null);
  const [solution, setSolution] = useState<string | null>(null);
  const [isSolving, setIsSolving] = useState(false);
  const [initialFormula, setInitialFormula] = useState('');

  const handleImageCapture = async (base64: string) => {
    setIsProcessing(true);
    try {
      const eq = await recognizeEquationFromImage(base64);
      setRecognizedEquation(eq);
      setShowImageInput(false);
    } catch (error) {
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGetSolution = async (eq: string, op: string) => {
    if (op === 'limit' || op === 'summation') {
      onModeChange('calculus');
      return;
    }
    setIsSolving(true);
    try {
      const sol = await getStepByStepSolution(eq, op);
      setSolution(sol);
    } catch (error) {
      console.error(error);
    } finally {
      setIsSolving(false);
    }
  };

  useEffect(() => {
    setSolution(null);
    setRecognizedEquation(null);
  }, [mode]);

  const [isStepsExpanded, setIsStepsExpanded] = useState(false);

  useEffect(() => {
    if (solution || isSolving) {
      setIsStepsExpanded(true);
    }
  }, [solution, isSolving]);

  const handleSaveFormula = (formula: string) => {
    setInitialFormula(formula);
    onModeChange('custom-solver');
  };

  const renderMode = () => {
    const val = initialValue || recognizedEquation || '';
    switch (mode) {
      case 'simple': return <SimpleCalc initialValue={val} onSolve={handleGetSolution} onScan={() => setShowImageInput(true)} onSaveFormula={handleSaveFormula} />;
      case 'calculus': return <CalculusCalc initialValue={val} onSolve={handleGetSolution} onScan={() => setShowImageInput(true)} />;
      case 'matrix': return <MatrixCalc onSolve={handleGetSolution} initialState={initialState} />;
      case 'vectors': return <VectorCalc initialState={initialState} />;
      case 'graphing': return <GraphingCalc initialValue={initialGraphInput || val} onScan={() => setShowImageInput(true)} />;
      case 'circuits': return <CircuitCalc />;
      case 'spreadsheet': return <SpreadsheetCalc />;
      case 'distribution': return <DistributionCalc initialState={initialState} />;
      case 'scan': return <ScanMode onPlot={onPlot} />;
      case 'paper': return <PaperSolver />;
      case 'history': return <HistoryMode />;
      case 'study-plan': return <StudyPlanMode />;
      case 'formulas': return <FormulaSheetMode />;
      case 'custom-solver': return <CustomFormulaSolver initialFormula={val || initialFormula} onScan={() => setShowImageInput(true)} />;
      case 'units': return <UnitConverter />;
      case 'molecule': return <MoleculeViewerMode />;
      default: return <SimpleCalc initialValue={val} onSolve={handleGetSolution} onSaveFormula={handleSaveFormula} />;
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-3 md:space-y-6 relative">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end border-b border-[var(--border-primary)] pb-2 md:pb-4 gap-2 md:gap-4">
        <div>
          <h2 className="font-serif italic text-xl md:text-3xl capitalize">{mode === 'scan' ? 'Scan Equation' : mode}</h2>
          <p className="text-[8px] md:text-[10px] font-mono uppercase tracking-widest opacity-40">
            Mode Active: {mode} / Precision: High
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4 md:gap-8">
        <div className="space-y-4 md:space-y-6 w-full">
          {renderMode()}
        </div>
        
        {(solution || isSolving) && (
          <div className="border border-[var(--border-primary)] bg-[var(--bg-secondary)] overflow-hidden shadow-sm transition-all duration-500">
            <button 
              onClick={() => setIsStepsExpanded(!isStepsExpanded)}
              className="w-full flex items-center justify-between p-4 bg-[var(--text-primary)] text-[var(--bg-primary)] font-mono uppercase tracking-widest text-[10px] sm:text-xs"
            >
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4" />
                <span>Step-by-Step Solution</span>
              </div>
              <motion.div
                animate={{ rotate: isStepsExpanded ? 180 : 0 }}
                transition={{ duration: 0.3 }}
              >
                <X className={cn("w-4 h-4 transition-transform", !isStepsExpanded && "rotate-45")} />
              </motion.div>
            </button>
            
            <AnimatePresence>
              {isStepsExpanded && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.4, ease: "easeInOut" }}
                >
                  <div className="p-6 md:p-8 bg-[var(--bg-secondary)] overflow-y-auto max-h-[60vh]">
                    {isSolving ? (
                      <div className="flex flex-col items-center justify-center py-12 gap-4 opacity-40">
                        <Loader2 className="w-8 h-8 animate-spin" />
                        <span className="text-[10px] font-mono uppercase tracking-widest">Generating detailed reasoning...</span>
                      </div>
                    ) : (
                      <div className="text-xs sm:text-sm leading-relaxed space-y-4 font-sans prose prose-sm max-w-none dark:prose-invert">
                        <div className="whitespace-pre-wrap">{solution}</div>
                        <div className="pt-4 border-t border-[var(--border-primary)]/10 flex justify-end">
                          <button 
                            onClick={() => {
                              setSolution(null);
                              setIsStepsExpanded(false);
                            }}
                            className="text-[9px] font-mono uppercase tracking-widest opacity-40 hover:opacity-100 underline"
                          >
                            Dismiss Solution
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showImageInput && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-6"
          >
            <div className="w-full max-w-2xl bg-[var(--bg-primary)] border border-[var(--border-primary)] p-8 relative">
              <button 
                onClick={() => setShowImageInput(false)}
                className="absolute top-4 right-4 p-2 hover:bg-[var(--accent-muted)] rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
              
              <div className="mb-8">
                <h3 className="font-serif italic text-2xl mb-2">Equation Scanner</h3>
                <p className="text-[10px] font-mono uppercase tracking-widest opacity-40">
                  Upload or take a photo of a mathematical expression to extract it.
                </p>
              </div>

              <ImageInput onCapture={handleImageCapture} isProcessing={isProcessing} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
