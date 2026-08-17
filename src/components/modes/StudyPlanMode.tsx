import React, { useState, useEffect } from 'react';
import { BookOpen, Sparkles, Loader2, BrainCircuit, Calendar, Target, RefreshCw } from 'lucide-react';
import { getHistory } from '../../lib/history';
import { generateStudyPlan } from '../../services/gemini';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

export default function StudyPlanMode() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [studyPlan, setStudyPlan] = useState<string | null>(null);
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
        Type: ${item.type}
        Title: ${item.title}
        Solution/Content: ${item.solution || JSON.stringify(item.content)}
      `).join('\n---\n');

      const plan = await generateStudyPlan(historyStr);
      setStudyPlan(plan);
    } catch (error) {
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center space-y-2">
        <h2 className="font-serif italic text-3xl">AI Study Coach</h2>
        <p className="text-[10px] font-mono uppercase tracking-widest opacity-40">Personalized learning paths based on your session history</p>
      </div>

      {!studyPlan ? (
        <div className="flex flex-col items-center justify-center py-20 border border-[var(--border-primary)] bg-[var(--bg-secondary)] gap-6 text-center px-6">
          <BrainCircuit className="w-16 h-16 opacity-10" />
          <div className="max-w-md space-y-2">
            <h3 className="font-serif italic text-xl">Ready for your personalized plan?</h3>
            <p className="text-xs opacity-60 leading-relaxed">
              Our AI coach will analyze your recent calculations, circuit designs, and solved papers to find exactly what you need to focus on next.
            </p>
          </div>
          
          {hasHistory ? (
            <button 
              onClick={handleGenerate}
              disabled={isGenerating}
              className="px-8 py-4 bg-[var(--text-primary)] text-[var(--bg-primary)] font-mono uppercase tracking-widest text-xs flex items-center gap-3 hover:opacity-80 transition-opacity disabled:opacity-50"
            >
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {isGenerating ? 'Analyzing History...' : 'Generate Study Plan'}
            </button>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <p className="text-[9px] font-mono uppercase tracking-widest text-red-500">History is empty</p>
              <p className="text-[8px] font-mono uppercase tracking-widest opacity-40">Solve some problems first to enable this feature</p>
            </div>
          )}
        </div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="flex justify-between items-center bg-[var(--text-primary)] text-[var(--bg-primary)] p-4">
            <div className="flex items-center gap-3">
              <Target className="w-5 h-5" />
              <span className="font-mono text-xs uppercase tracking-widest">Your Personalized Path</span>
            </div>
            <button 
              onClick={handleGenerate}
              disabled={isGenerating}
              className="p-2 hover:opacity-70 transition-opacity"
              title="Regenerate"
            >
              <RefreshCw className={cn("w-4 h-4", isGenerating && "animate-spin")} />
            </button>
          </div>

          <div className="border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-8 shadow-[4px_4px_0px_0px_var(--shadow-color)]">
            <div className="prose prose-sm max-w-none font-sans leading-relaxed dark:prose-invert prose-table:border-collapse prose-th:border prose-th:border-[var(--border-primary)] prose-th:p-2 prose-td:border prose-td:border-[var(--border-primary)]/20 prose-td:p-2 prose-tr:border-b">
              <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkMath]} 
                rehypePlugins={[rehypeKatex]}
              >
                {studyPlan}
              </ReactMarkdown>
            </div>
          </div>

          <div className="p-4 border border-[var(--border-primary)] bg-[var(--bg-tertiary)] text-[10px] font-mono uppercase tracking-widest flex items-center gap-3">
            <Calendar className="w-4 h-4" />
            <span>Plan updated based on last {getHistory().length} sessions.</span>
          </div>
        </motion.div>
      )}
    </div>
  );
}

function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}
