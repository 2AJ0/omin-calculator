import React, { useState, useEffect } from 'react';
import { FileCode, Sparkles, Loader2, Search, Download, Book, RefreshCw } from 'lucide-react';
import { getHistory } from '../../lib/history';
import { extractFormulasFromHistory } from '../../services/gemini';
import { motion } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { jsPDF } from 'jspdf';
import { haptic } from '../../lib/utils';

export default function FormulaSheetMode() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [formulas, setFormulas] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [hasHistory, setHasHistory] = useState(false);

  useEffect(() => {
    const history = getHistory();
    setHasHistory(history.length > 0);
  }, []);

  const handleGenerate = async () => {
    const history = getHistory();
    if (history.length === 0) return;

    setIsGenerating(true);
    try {
      const historyStr = history.map(item => `
        Title: ${item.title}
        Solution: ${item.solution || ''}
      `).join('\n---\n');

      const extracted = await extractFormulasFromHistory(historyStr);
      setFormulas(extracted);
    } catch (error) {
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const exportPDF = () => {
    if (!formulas) return;
    const doc = new jsPDF();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text("Personalized Formula Sheet", 20, 30);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Generated: ${new Date().toLocaleString()}`, 20, 40);
    
    const splitText = doc.splitTextToSize(formulas, 170);
    doc.text(splitText, 20, 55);
    doc.save(`formulas-${Date.now()}.pdf`);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex justify-between items-end">
        <div className="space-y-2">
          <h2 className="font-serif italic text-3xl">Formula Reference</h2>
          <p className="text-[10px] font-mono uppercase tracking-widest opacity-40">Auto-extracted from your recent academic activities</p>
        </div>
        {formulas && (
          <button 
            onClick={() => {
              haptic('light');
              exportPDF();
            }}
            className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest hover:opacity-70 transition-opacity"
          >
            <Download className="w-3 h-3" /> Export PDF
          </button>
        )}
      </div>

      {!formulas ? (
        <div className="flex flex-col items-center justify-center py-20 border border-[var(--border-primary)] bg-[var(--bg-secondary)] gap-6 text-center px-6">
          <Book className="w-16 h-16 opacity-10" />
          <div className="max-w-md space-y-2">
            <h3 className="font-serif italic text-xl">Build your personalized sheet</h3>
            <p className="text-xs opacity-60 leading-relaxed">
              We'll scan your history and extract the key formulas, definitions, and identities you've encountered so far.
            </p>
          </div>
          
          {hasHistory ? (
            <button 
              onClick={() => {
                haptic('medium');
                handleGenerate();
              }}
              disabled={isGenerating}
              className="px-8 py-4 bg-[var(--text-primary)] text-[var(--bg-primary)] font-mono uppercase tracking-widest text-xs flex items-center gap-3 hover:opacity-80 transition-opacity disabled:opacity-50"
            >
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {isGenerating ? 'Extracting Formulas...' : 'Generate Reference Sheet'}
            </button>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <p className="text-[9px] font-mono uppercase tracking-widest text-red-500">No activity yet</p>
              <p className="text-[8px] font-mono uppercase tracking-widest opacity-40">Solve some problems to extract formulas</p>
            </div>
          )}
        </div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-6"
        >
          <div className="flex gap-4">
             <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 opacity-30" />
                <input 
                  type="text" 
                  placeholder="Search formulas (e.g. Ohm's, Quadratic...)"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-[var(--bg-secondary)] border border-[var(--border-primary)] pl-10 pr-4 py-3 font-mono text-xs focus:ring-0"
                />
             </div>
             <button 
              onClick={() => {
                haptic('light');
                handleGenerate();
              }}
              disabled={isGenerating}
              className="p-3 bg-[var(--text-primary)] text-[var(--bg-primary)] hover:opacity-80 transition-opacity disabled:opacity-50"
             >
                <RefreshCw className={cn("w-4 h-4", isGenerating && "animate-spin")} />
             </button>
          </div>

          <div className="border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-8 md:p-12 shadow-[8px_8px_0px_0px_var(--shadow-color)]">
            <div className="prose prose-sm max-w-none font-sans leading-relaxed dark:prose-invert prose-table:border-collapse prose-th:border prose-th:border-[var(--border-primary)] prose-th:p-2 prose-td:border prose-td:border-[var(--border-primary)]/20 prose-td:p-2 prose-tr:border-b">
              <ReactMarkdown 
                remarkPlugins={[remarkGfm, remarkMath]} 
                rehypePlugins={[rehypeKatex]}
              >
                {formulas}
              </ReactMarkdown>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}
