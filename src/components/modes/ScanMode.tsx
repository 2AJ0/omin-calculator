import React, { useState, useRef, useCallback } from 'react';
import Webcam from 'react-webcam';
import { Camera, Upload, Loader2, ChevronDown, ChevronUp, Send, Sparkles, FileBarChart, LineChart } from 'lucide-react';
import { recognizeEquationFromImage, getStepByStepSolution } from '../../services/gemini';
import { motion, AnimatePresence } from 'motion/react';
import { useDropzone } from 'react-dropzone';
import { saveToHistory } from '../../lib/history';
import { cn, haptic } from '../../lib/utils';
import { jsPDF } from 'jspdf';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

interface ScanModeProps {
  onPlot?: (equation: string) => void;
}

export default function ScanMode({ onPlot }: ScanModeProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [recognizedEquation, setRecognizedEquation] = useState<string | null>(null);
  const [solution, setSolution] = useState<string | null>(null);
  const [isSolving, setIsSolving] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [followUp, setFollowUp] = useState('');
  const [chatHistory, setChatHistory] = useState<{ role: 'user' | 'ai', text: string }[]>([]);
  const [isWaitingForChat, setIsWaitingForChat] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  React.useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768 || /Mobi|Android/i.test(navigator.userAgent));
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const webcamRef = useRef<Webcam>(null);

  const processImage = async (base64: string) => {
    setIsProcessing(true);
    setRecognizedEquation(null);
    setSolution(null);
    setShowSteps(false);
    setChatHistory([]);
    
    try {
      const eq = await recognizeEquationFromImage(base64);
      setRecognizedEquation(eq);
      
      // Automatically solve after recognition
      setIsSolving(true);
      const sol = await getStepByStepSolution(eq, "solve");
      setSolution(sol);
      setIsSolving(false);

      saveToHistory({
        type: 'scan',
        title: `Scanned: ${eq.substring(0, 20)}...`,
        content: { equation: eq },
        solution: sol
      });
    } catch (error) {
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      processImage(imageSrc.split(',')[1]);
      setCameraEnabled(false);
    }
  }, [webcamRef]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;
        processImage(base64.split(',')[1]);
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    accept: { 'image/*': [] },
    multiple: false
  } as any);

  const handleFollowUp = async () => {
    if (!followUp.trim() || !solution) return;
    
    const userMsg = followUp;
    setFollowUp('');
    setChatHistory(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsWaitingForChat(true);

    try {
      // We'll use getStepByStepSolution as a proxy for chat for now, 
      // but ideally we'd have a specific chat service.
      // For this implementation, we'll just ask Gemini to answer the follow-up based on the context.
      const context = `The original equation was: ${recognizedEquation}. The solution provided was: ${solution}. The user is asking: ${userMsg}`;
      const aiResponse = await getStepByStepSolution(context, "answer follow-up question");
      setChatHistory(prev => [...prev, { role: 'ai', text: aiResponse }]);
    } catch (error) {
      console.error(error);
    } finally {
      setIsWaitingForChat(false);
    }
  };

  const exportPDF = () => {
    if (!solution) return;
    const doc = new jsPDF();
    doc.setFont("helvetica", "bold");
    doc.text("Engineering Companion Scan Report", 20, 20);
    doc.setFont("helvetica", "normal");
    doc.text(`Equation: ${recognizedEquation}`, 20, 30);
    doc.text("Solution:", 20, 45);
    const splitText = doc.splitTextToSize(solution, 170);
    doc.text(splitText, 20, 55);
    doc.save(`scan-report-${Date.now()}.pdf`);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {!recognizedEquation && !isProcessing && (
        <div className="space-y-6">
          {cameraEnabled ? (
            <div className="relative border border-[#141414] bg-black aspect-video overflow-hidden">
              <Webcam
                audio={false}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-4">
                <button 
                  onClick={() => {
                    haptic('medium');
                    capture();
                  }}
                  className="px-6 py-3 bg-white text-[#141414] font-mono uppercase tracking-widest text-xs flex items-center gap-2 hover:bg-[#E4E3E0] transition-colors"
                >
                  <Camera className="w-4 h-4" /> Capture
                </button>
                <button 
                  onClick={() => {
                    haptic('light');
                    setCameraEnabled(false);
                  }}
                  className="px-6 py-3 bg-[#141414] text-white font-mono uppercase tracking-widest text-xs flex items-center gap-2 hover:bg-black transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className={cn("grid gap-6", isMobile ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1")}>
              <div 
                {...getRootProps()} 
                className={`
                  border-2 border-dashed border-[#141414] p-12 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-4
                  ${isDragActive ? 'bg-[#141414]/5 scale-[0.99]' : 'hover:bg-[#141414]/5'}
                `}
              >
                <input {...getInputProps()} />
                <Upload className="w-10 h-10 opacity-40" />
                <div>
                  <p className="font-serif italic text-lg">{isMobile ? "Upload Image" : "Upload Question"}</p>
                  <p className="text-[10px] font-mono uppercase tracking-widest opacity-40 mt-1">Drag & drop or click</p>
                </div>
              </div>

              {isMobile && (
                <button 
                  onClick={() => {
                    haptic('medium');
                    setCameraEnabled(true);
                  }}
                  className="border-2 border-[#141414] p-12 text-center hover:bg-[#141414] hover:text-white transition-all flex flex-col items-center justify-center gap-4 group"
                >
                  <Camera className="w-10 h-10 opacity-40 group-hover:opacity-100 transition-opacity" />
                  <div>
                    <p className="font-serif italic text-lg">Use Camera</p>
                    <p className="text-[10px] font-mono uppercase tracking-widest opacity-40 group-hover:opacity-60 mt-1 transition-opacity">Take a photo now</p>
                  </div>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {isProcessing && (
        <div className="py-20 flex flex-col items-center justify-center gap-4 opacity-40">
          <Loader2 className="w-12 h-12 animate-spin" />
          <p className="font-mono uppercase tracking-widest text-xs">Analyzing Equation...</p>
        </div>
      )}

      {recognizedEquation && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="border border-[#141414] p-8 bg-white shadow-sm">
              <div className="flex justify-between items-start mb-6">
                <span className="text-[10px] font-mono uppercase tracking-widest opacity-40">Recognized Equation</span>
                <div className="flex gap-4">
                  {recognizedEquation && onPlot && (
                    <button 
                      onClick={() => {
                        haptic('medium');
                        onPlot(recognizedEquation);
                      }}
                      className="text-[10px] font-mono uppercase tracking-widest opacity-40 hover:opacity-100 flex items-center gap-1"
                    >
                      <LineChart className="w-3 h-3" /> Plot on Graph
                    </button>
                  )}
                  <button 
                    onClick={() => {
                      haptic('light');
                      exportPDF();
                    }}
                    className="text-[10px] font-mono uppercase tracking-widest opacity-40 hover:opacity-100 flex items-center gap-1"
                  >
                    <FileBarChart className="w-3 h-3" /> PDF Report
                  </button>
                  <button 
                    onClick={() => {
                      haptic('light');
                      setRecognizedEquation(null);
                      setSolution(null);
                    }}
                    className="text-[10px] font-mono uppercase tracking-widest opacity-40 hover:opacity-100 underline"
                  >
                    Scan Another
                  </button>
                </div>
              </div>
            <div className="text-3xl font-serif text-center py-4">
              {recognizedEquation}
            </div>
          </div>

          {isSolving ? (
            <div className="flex flex-col items-center justify-center gap-3 py-10 opacity-40">
              <Loader2 className="w-8 h-8 animate-spin" />
              <span className="text-[10px] font-mono uppercase tracking-widest">Calculating Result...</span>
            </div>
          ) : solution && (
            <div className="space-y-4">
              <div className="border border-[#141414] overflow-hidden">
                <button 
                  onClick={() => {
                    haptic('light');
                    setShowSteps(!showSteps);
                  }}
                  className="w-full flex items-center justify-between p-4 bg-[#141414] text-white font-mono uppercase tracking-widest text-[10px]"
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-3 h-3" />
                    <span>View Step-by-Step Solution</span>
                  </div>
                  {showSteps ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                
                <AnimatePresence>
                  {showSteps && (
                    <motion.div 
                      initial={{ height: 0 }}
                      animate={{ height: 'auto' }}
                      exit={{ height: 0 }}
                      className="bg-white border-t border-[#141414]"
                    >
                      <div className="p-6 font-sans text-sm leading-relaxed prose prose-sm max-w-none dark:prose-invert prose-table:border-collapse prose-th:border prose-td:border">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm, remarkMath]}
                          rehypePlugins={[rehypeKatex]}
                        >
                          {solution}
                        </ReactMarkdown>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Chat Interface */}
              <div className="border border-[#141414] bg-[#141414]/5 p-6 space-y-4">
                <h4 className="font-serif italic text-lg">Follow-up Questions</h4>
                <div className="space-y-4 max-h-60 overflow-y-auto pr-2">
                  {chatHistory.map((msg, i) => (
                    <div key={i} className={cn(
                      "flex flex-col gap-1",
                      msg.role === 'user' ? "items-end" : "items-start"
                    )}>
                        <div className={cn(
                          "max-w-[80%] p-3 text-xs font-mono prose prose-sm max-w-none prose-table:border-collapse prose-th:border prose-td:border",
                          msg.role === 'user' ? "bg-[#141414] text-white" : "bg-white border border-[#141414]"
                        )}>
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm, remarkMath]}
                            rehypePlugins={[rehypeKatex]}
                          >
                            {msg.text}
                          </ReactMarkdown>
                        </div>
                    </div>
                  ))}
                  {isWaitingForChat && (
                    <div className="flex items-center gap-2 opacity-40">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span className="text-[8px] font-mono uppercase">AI is thinking...</span>
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <input 
                    type="text"
                    value={followUp}
                    onChange={(e) => setFollowUp(e.target.value)}
                    placeholder="Ask a follow-up question..."
                    className="flex-1 bg-transparent border-b border-[#141414] font-mono text-xs focus:ring-0 p-2"
                    onKeyDown={(e) => e.key === 'Enter' && handleFollowUp()}
                  />
                  <button 
                    onClick={() => {
                      haptic('medium');
                      handleFollowUp();
                    }}
                    disabled={isWaitingForChat || !followUp.trim()}
                    className="p-2 bg-[#141414] text-white disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
