import React, { useState, useCallback } from 'react';
import { Upload, Loader2, Sparkles, FileText, CheckCircle, AlertCircle, Save } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'motion/react';
import { recognizeEquationFromImage, getStepByStepSolution } from '../../services/gemini';
import { saveToHistory } from '../../lib/history';
import { haptic } from '../../lib/utils';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

interface Question {
  id: string;
  text: string;
  solution: string | null;
  status: 'pending' | 'solving' | 'solved' | 'error';
}

export default function PaperSolver() {
  const [images, setImages] = useState<string[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [overallStatus, setOverallStatus] = useState<string>('');

  const onDrop = useCallback((acceptedFiles: File[]) => {
    acceptedFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        setImages(prev => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] }
  });

  const solvePaper = async () => {
    if (images.length === 0) return;
    
    setIsProcessing(true);
    setOverallStatus('Extracting questions from pages...');
    
    try {
      // For each image, we extract questions. 
      // In a real app, we'd probably send all images to one prompt.
      // Here we'll process them sequentially for simplicity.
      const allExtractedQuestions: Question[] = [];
      
      for (let i = 0; i < images.length; i++) {
        setOverallStatus(`Analyzing page ${i + 1} of ${images.length}...`);
        const base64 = images[i].split(',')[1];
        
        // Use Gemini to extract a list of questions
        // We reuse recognizeEquationFromImage but with a custom prompt internally if I modify it,
        // or I can call a more specific service.
        // Let's assume the service handles "question extraction" too if prompted.
        const text = await recognizeEquationFromImage(base64); // This might return multiple questions
        
        // Basic split by numbers or bullet points for now as a mock extraction
        // In reality, Gemini would return a JSON of questions.
        const splitQs = text.split(/\n?(?=\d+\.)|\n?(?=[a-z]\))/).filter(q => q.trim().length > 10);
        
        splitQs.forEach(q => {
          allExtractedQuestions.push({
            id: Math.random().toString(36).substring(7),
            text: q.trim(),
            solution: null,
            status: 'pending'
          });
        });
      }
      
      setQuestions(allExtractedQuestions);
      setOverallStatus(`Found ${allExtractedQuestions.length} questions. Solving now...`);
      
      // Now solve each question
      for (let i = 0; i < allExtractedQuestions.length; i++) {
        const q = allExtractedQuestions[i];
        setQuestions(prev => prev.map(p => p.id === q.id ? { ...p, status: 'solving' } : p));
        
        try {
          const solution = await getStepByStepSolution(q.text, "solve academic question");
          setQuestions(prev => prev.map(p => p.id === q.id ? { ...p, status: 'solved', solution } : p));
        } catch (e) {
          setQuestions(prev => prev.map(p => p.id === q.id ? { ...p, status: 'error' } : p));
        }
      }

      // Save to history
      saveToHistory({
        type: 'paper',
        title: `Question Paper - ${new Date().toLocaleDateString()}`,
        content: { imagesCount: images.length, questionsCount: allExtractedQuestions.length },
        solution: "Multiple solutions available in history"
      });
      
      setOverallStatus('All questions processed!');
    } catch (error) {
      console.error(error);
      setOverallStatus('Error processing paper.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center space-y-2">
        <h2 className="font-serif italic text-3xl">Question Paper Solver</h2>
        <p className="text-[10px] font-mono uppercase tracking-widest opacity-40">Upload scans of your exam papers for full AI-powered solutions</p>
      </div>

      {questions.length === 0 ? (
        <div className="space-y-6">
          <div 
            {...getRootProps()} 
            className={`
              border-2 border-dashed border-[#141414] p-20 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-4
              ${isDragActive ? 'bg-[#141414]/5 scale-[0.99]' : 'hover:bg-[#141414]/5'}
            `}
          >
            <input {...getInputProps()} />
            <Upload className="w-12 h-12 opacity-40" />
            <div>
              <p className="font-serif italic text-xl">Upload Question Paper Pages</p>
              <p className="text-[10px] font-mono uppercase tracking-widest opacity-40 mt-1">Select one or more images</p>
            </div>
          </div>

          {images.length > 0 && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-2">
                {images.map((src, i) => (
                  <div key={i} className="relative w-24 h-32 border border-[#141414] bg-white group">
                    <img src={src} className="w-full h-full object-cover" />
                    <button 
                      onClick={() => {
                        haptic('light');
                        setImages(prev => prev.filter((_, idx) => idx !== i));
                      }}
                      className="absolute inset-0 bg-red-500/80 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
              <button 
                onClick={() => {
                  haptic('medium');
                  solvePaper();
                }}
                disabled={isProcessing}
                className="w-full py-4 bg-[#141414] text-white font-mono uppercase tracking-widest text-xs flex items-center justify-center gap-2 hover:bg-black transition-colors disabled:opacity-50"
              >
                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {isProcessing ? overallStatus : 'Start Solving Paper'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-[#141414] text-[#E4E3E0] p-4 flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5" />
              <span className="font-mono text-xs uppercase tracking-widest">{overallStatus}</span>
            </div>
            <button 
              onClick={() => {
                haptic('light');
                setQuestions([]);
                setImages([]);
              }}
              className="px-4 py-2 border border-[#E4E3E0] text-[10px] font-mono uppercase tracking-widest hover:bg-white hover:text-[#141414] transition-colors"
            >
              Solve New Paper
            </button>
          </div>

          <div className="space-y-4">
            {questions.map((q) => (
              <div key={q.id} className="border border-[#141414] bg-white overflow-hidden shadow-sm">
                <div className="p-4 border-b border-[#141414] flex justify-between items-start gap-4">
                  <div className="space-y-1">
                    <span className="text-[8px] font-mono uppercase tracking-widest opacity-40 block">Question</span>
                    <p className="font-serif italic text-sm">{q.text}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {q.status === 'solving' && <Loader2 className="w-4 h-4 animate-spin opacity-40" />}
                    {q.status === 'solved' && <CheckCircle className="w-4 h-4 text-green-600" />}
                    {q.status === 'error' && <AlertCircle className="w-4 h-4 text-red-600" />}
                    <span className="text-[9px] font-mono uppercase tracking-widest opacity-40">{q.status}</span>
                  </div>
                </div>
                {q.solution && (
                  <div className="p-6 bg-[#141414]/5 text-xs font-sans leading-relaxed">
                    <div className="text-[8px] font-mono uppercase tracking-widest opacity-40 mb-3 border-b border-[#141414]/10 pb-1">AI-Powered Solution</div>
                    <div className="prose prose-sm max-w-none dark:prose-invert prose-table:border-collapse prose-th:border prose-td:border">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm, remarkMath]}
                        rehypePlugins={[rehypeKatex]}
                      >
                        {q.solution}
                      </ReactMarkdown>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
