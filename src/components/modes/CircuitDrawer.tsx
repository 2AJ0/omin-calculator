import React, { useState, useRef, useEffect } from 'react';
import { Stage, Layer, Line, Rect, Circle, Text, Group } from 'react-konva';
import { Zap, Square, Minus, MousePointer2, Trash2, CheckCircle2, Loader2, Send, Move, Sparkles, Download, Users, FileBarChart } from 'lucide-react';
import { analyzeCircuit } from '../../services/gemini';
import { io, Socket } from 'socket.io-client';
import { jsPDF } from 'jspdf';

interface Element {
  id: string;
  type: 'resistor' | 'voltage' | 'wire';
  points: number[];
  value: number;
  label: string;
}

const GRID_SIZE = 20;
const SNAP_THRESHOLD = 15;

export default function CircuitDrawer() {
  const [elements, setElements] = useState<Element[]>([]);
  const [selectedTool, setSelectedTool] = useState<'resistor' | 'voltage' | 'wire' | 'select'>('wire');
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPoints, setCurrentPoints] = useState<number[]>([]);
  const stageRef = useRef<any>(null);
  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 });
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Real-time Collaboration State
  const [socket, setSocket] = useState<Socket | null>(null);
  const [roomId, setRoomId] = useState<string>('');
  const [isCollaborating, setIsCollaborating] = useState(false);
  const [remoteCursors, setRemoteCursors] = useState<Record<string, { x: number, y: number, name: string }>>({});

  useEffect(() => {
    const newSocket = io();
    setSocket(newSocket);

    newSocket.on('state-updated', (newElements: Element[]) => {
      setElements(newElements);
    });

    newSocket.on('init-state', (initialElements: Element[]) => {
      setElements(initialElements);
    });

    newSocket.on('cursor-moved', ({ userId, cursor }: { userId: string, cursor: { x: number, y: number, name: string } }) => {
      setRemoteCursors(prev => ({ ...prev, [userId]: cursor }));
    });

    newSocket.on('user-left', (userId: string) => {
      setRemoteCursors(prev => {
        const next = { ...prev };
        delete next[userId];
        return next;
      });
    });

    return () => {
      newSocket.disconnect();
    };
  }, []);

  const joinRoom = (id: string) => {
    if (!socket || !id) return;
    socket.emit('join-room', id);
    setRoomId(id);
    setIsCollaborating(true);
  };

  const syncState = (newElements: Element[]) => {
    if (socket && isCollaborating) {
      socket.emit('update-state', { roomId, elements: newElements });
    }
  };

  const handleMouseMoveRaw = (e: any) => {
    if (socket && isCollaborating) {
      const stage = e.target.getStage();
      const pos = stage.getPointerPosition();
      socket.emit('cursor-move', { roomId, cursor: { x: pos.x, y: pos.y, name: 'Student' } });
    }
    
    if (!isDrawing) return;
    const stage = e.target.getStage();
    const pos = stage.getPointerPosition();
    const snapped = getSnappedPoint(pos.x, pos.y);
    setCurrentPoints([currentPoints[0], currentPoints[1], snapped.x, snapped.y]);
  };

  const snapToGrid = (val: number) => Math.round(val / GRID_SIZE) * GRID_SIZE;

  const getSnappedPoint = (x: number, y: number) => {
    // 1. Try snapping to terminals of existing elements
    for (const el of elements) {
      // Check start point
      const dx1 = x - el.points[0];
      const dy1 = y - el.points[1];
      if (Math.sqrt(dx1 * dx1 + dy1 * dy1) < SNAP_THRESHOLD) {
        return { x: el.points[0], y: el.points[1] };
      }
      // Check end point
      const dx2 = x - el.points[2];
      const dy2 = y - el.points[3];
      if (Math.sqrt(dx2 * dx2 + dy2 * dy2) < SNAP_THRESHOLD) {
        return { x: el.points[2], y: el.points[3] };
      }
    }
    // 2. Fallback to grid snapping
    return { x: snapToGrid(x), y: snapToGrid(y) };
  };
  
  // AI Calculation State
  const [isCalculating, setIsCalculating] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        setContainerSize({
          width: containerRef.current.offsetWidth,
          height: 600
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const [selectedId, setSelectedId] = useState<string | null>(null);

  const handleMouseDown = (e: any) => {
    if (showPrompt) return;

    const stage = e.target.getStage();
    const pos = stage.getPointerPosition();
    const snapped = getSnappedPoint(pos.x, pos.y);

    if (selectedTool === 'select') {
      const clickedOnEmpty = e.target === stage;
      if (clickedOnEmpty) {
        setSelectedId(null);
      }
      return;
    }

    setIsDrawing(true);
    setCurrentPoints([snapped.x, snapped.y, snapped.x, snapped.y]);
  };

  const handleElementClick = (id: string) => {
    if (selectedTool === 'select') {
      setSelectedId(id);
    }
  };

  const handleMouseUp = () => {
    if (!isDrawing) return;

    const type = selectedTool as 'resistor' | 'voltage' | 'wire';
    
    // Validation: Ensure the element has length
    const dx = Math.abs(currentPoints[2] - currentPoints[0]);
    const dy = Math.abs(currentPoints[3] - currentPoints[1]);
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance < GRID_SIZE / 2) {
      setIsDrawing(false);
      setCurrentPoints([]);
      return;
    }

    const count = elements.filter(el => el.type === type).length + 1;
    
    const newElement: Element = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      points: [...currentPoints],
      value: type === 'resistor' ? 10 : (type === 'voltage' ? 12 : 0),
      label: type === 'resistor' ? `R${count}` : (type === 'voltage' ? `V${count}` : '')
    };

    const updated = [...elements, newElement];
    setElements(updated);
    syncState(updated);
    setIsDrawing(false);
    setCurrentPoints([]);
  };

  const handleDragEnd = (id: string, e: any) => {
    const node = e.target;
    const dx = snapToGrid(node.x());
    const dy = snapToGrid(node.y());
    
    const updated = elements.map(el => {
      if (el.id === id) {
        return {
          ...el,
          points: [
            el.points[0] + dx,
            el.points[1] + dy,
            el.points[2] + dx,
            el.points[3] + dy
          ]
        };
      }
      return el;
    });
    setElements(updated);
    syncState(updated);
    
    // Reset group position to 0,0 since we updated the points in state
    node.position({ x: 0, y: 0 });
  };

  const updateElementValue = (id: string, value: number) => {
    const el = elements.find(e => e.id === id);
    if (!el) return;

    let validatedValue = value;
    if (el.type === 'resistor') {
      validatedValue = Math.max(0.01, Math.min(10000000, value));
    } else if (el.type === 'voltage') {
      validatedValue = Math.max(0, Math.min(1000, value));
    }

    const updated = elements.map(el => el.id === id ? { ...el, value: validatedValue } : el);
    setElements(updated);
    syncState(updated);
  };

  const removeElement = (id: string) => {
    const updated = elements.filter(el => el.id !== id);
    setElements(updated);
    syncState(updated);
    if (selectedId === id) setSelectedId(null);
  };

  const clearCanvas = () => {
    setElements([]);
    syncState([]);
    setResult(null);
    setShowPrompt(false);
  };

  const handleComplete = () => {
    if (elements.length === 0) return;
    setShowPrompt(true);
    setResult(null);
  };

  const runCalculation = async (customQuery?: string) => {
    const finalQuery = customQuery || query;
    if (!finalQuery.trim()) return;
    
    setIsCalculating(true);
    if (!customQuery) setShowPrompt(true);
    
    try {
      const circuitDescription = elements.map(el => {
        const [x1, y1, x2, y2] = el.points;
        if (el.type === 'wire') return `Wire from (${x1}, ${y1}) to (${x2}, ${y2})`;
        const unit = el.type === 'resistor' ? 'Ohms' : 'Volts';
        return `${el.type === 'resistor' ? 'Resistor' : 'Voltage Source'} ${el.label} (${el.value} ${unit}) connected between (${x1}, ${y1}) and (${x2}, ${y2})`;
      }).join('\n');

      const response = await analyzeCircuit(circuitDescription, finalQuery);
      setResult(response);
      setShowPrompt(true);
    } catch (error) {
      console.error("AI Calculation error:", error);
      setResult("Error calculating. Please check your connection and try again.");
    } finally {
      setIsCalculating(false);
    }
  };

  const exportLabReport = async () => {
    if (!stageRef.current) return;
    
    const doc = new jsPDF();
    const timestamp = new Date().toLocaleString();
    
    // Header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("Engineering Companion Lab Report", 20, 30);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Generated on: ${timestamp}`, 20, 40);
    doc.text(`System Reference: v1.0.42_stable`, 20, 45);
    
    // Circuit Schematic
    doc.setFontSize(14);
    doc.text("1. Circuit Schematic", 20, 60);
    
    const dataURL = stageRef.current.toDataURL();
    doc.addImage(dataURL, 'PNG', 20, 65, 170, 100);
    
    // Components List
    doc.text("2. Component Specifications", 20, 175);
    doc.setFontSize(10);
    let y = 185;
    elements.filter(el => el.type !== 'wire').forEach(el => {
      const unit = el.type === 'resistor' ? 'Ohms' : 'Volts';
      doc.text(`${el.label}: ${el.value} ${unit}`, 25, y);
      y += 7;
    });
    
    // AI Analysis
    if (result) {
      doc.addPage();
      doc.setFontSize(14);
      doc.text("3. AI Behavior Analysis & Calculations", 20, 30);
      doc.setFontSize(10);
      doc.text("Research Query: " + (query || "General Analysis"), 20, 40);
      
      const splitResult = doc.splitTextToSize(result, 170);
      doc.text(splitResult, 20, 50);
    }
    
    // Footer on all pages
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.line(20, 280, 190, 280);
        doc.text("Built by students for the students, powered by AI", 20, 285);
        doc.text(`Page ${i} of ${pageCount}`, 170, 285);
    }

    doc.save(`lab-report-${Date.now()}.pdf`);
  };

  return (
    <div className="space-y-4">
      {/* Collaboration Header */}
      <div className="flex flex-col sm:flex-row justify-between items-center bg-[#141414] text-[#E4E3E0] p-4 gap-4">
        <div className="flex items-center gap-3">
          <Users className="w-5 h-5" />
          <div className="flex flex-col">
            <span className="text-[10px] font-mono uppercase tracking-widest">Collaborative Session</span>
            <span className="text-[8px] font-mono opacity-60">
              {isCollaborating ? `Connected to Room: ${roomId}` : 'Single User Mode'}
            </span>
          </div>
        </div>
        {!isCollaborating ? (
          <div className="flex gap-2">
            <input 
              type="text" 
              placeholder="Enter Room Code..." 
              className="bg-white/10 border border-white/20 px-3 py-1 text-[10px] font-mono focus:ring-0 w-32 text-white"
              onKeyDown={(e) => {
                if (e.key === 'Enter') joinRoom((e.target as HTMLInputElement).value);
              }}
            />
            <button 
              onClick={() => joinRoom(Math.random().toString(36).substring(7))}
              className="px-3 py-1 bg-white text-[#141414] text-[10px] font-mono uppercase tracking-widest hover:bg-[#E4E3E0]"
            >
              Create Room
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
             <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
             <span className="text-[10px] font-mono uppercase">Live Sync Active</span>
             <button 
               onClick={() => {
                 navigator.clipboard.writeText(roomId);
                 alert('Room Code Copied!');
               }}
               className="ml-2 text-[8px] font-mono hover:underline opacity-60"
             >
               Copy Code
             </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 p-2 border border-[#141414] bg-white">
        <button 
          onClick={() => setSelectedTool('select')}
          className={`p-2 transition-colors ${selectedTool === 'select' ? 'bg-[#141414] text-white' : 'hover:bg-[#141414]/5'}`}
          title="Select"
        >
          <MousePointer2 className="w-4 h-4" />
        </button>
        <div className="w-px h-6 bg-[#141414]/10 mx-1" />
        <button 
          onClick={() => setSelectedTool('wire')}
          className={`p-2 transition-colors ${selectedTool === 'wire' ? 'bg-[#141414] text-white' : 'hover:bg-[#141414]/5'}`}
          title="Wire"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button 
          onClick={() => setSelectedTool('resistor')}
          className={`p-2 transition-colors ${selectedTool === 'resistor' ? 'bg-[#141414] text-white' : 'hover:bg-[#141414]/5'}`}
          title="Resistor"
        >
          <Square className="w-4 h-4" />
        </button>
        <button 
          onClick={() => setSelectedTool('voltage')}
          className={`p-2 transition-colors ${selectedTool === 'voltage' ? 'bg-[#141414] text-white' : 'hover:bg-[#141414]/5'}`}
          title="Voltage Source"
        >
          <Zap className="w-4 h-4" />
        </button>
        <div className="flex-1" />
        <button 
          onClick={handleComplete}
          disabled={elements.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-[10px] font-mono uppercase tracking-widest hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <CheckCircle2 className="w-3 h-3" /> Complete
        </button>
        <button 
          onClick={clearCanvas}
          className="p-2 hover:text-red-500 transition-colors"
          title="Clear All"
        >
          <Trash2 className="w-4 h-4" />
        </button>
        <button 
          onClick={() => {
            if (stageRef.current) {
              const dataURL = stageRef.current.toDataURL();
              const link = document.createElement('a');
              link.download = `circuit-${Date.now()}.png`;
              link.href = dataURL;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
            }
          }}
          className="p-2 hover:text-blue-500 transition-colors"
          title="Export as Image"
        >
          <Download className="w-4 h-4" />
        </button>
      </div>

      <div className="relative">
        <div 
          ref={containerRef}
          className="border border-[#141414] bg-[#E4E3E0] relative overflow-hidden cursor-crosshair"
          style={{ height: '600px' }}
        >
          <Stage
            width={containerSize.width}
            height={containerSize.height}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMoveRaw}
            onMouseUp={handleMouseUp}
            ref={stageRef}
          >
            <Layer>
              {/* Grid lines */}
              {Array.from({ length: Math.ceil(containerSize.width / GRID_SIZE) + 1 }).map((_, i) => (
                <Line key={`v-${i}`} points={[i * GRID_SIZE, 0, i * GRID_SIZE, 600]} stroke="#141414" strokeWidth={0.5} opacity={0.05} />
              ))}
              {Array.from({ length: Math.ceil(600 / GRID_SIZE) + 1 }).map((_, i) => (
                <Line key={`h-${i}`} points={[0, i * GRID_SIZE, containerSize.width, i * GRID_SIZE]} stroke="#141414" strokeWidth={0.5} opacity={0.05} />
              ))}

              {elements.map((el) => {
                const [x1, y1, x2, y2] = el.points;
                const midX = (x1 + x2) / 2;
                const midY = (y1 + y2) / 2;
                const isSelected = selectedId === el.id;
                const isSelectMode = selectedTool === 'select';

                const terminals = (
                  <>
                    <Circle x={x1} y={y1} radius={3} fill="#141414" opacity={0.3} />
                    <Circle x={x2} y={y2} radius={3} fill="#141414" opacity={0.3} />
                  </>
                );

                if (el.type === 'wire') {
                  return (
                    <Group 
                      key={el.id} 
                      draggable={isSelectMode}
                      onDragEnd={(e) => handleDragEnd(el.id, e)}
                    >
                      <Line 
                        points={el.points} 
                        stroke={isSelected ? "#3b82f6" : "#141414"} 
                        strokeWidth={isSelected ? 4 : 2} 
                        onClick={() => handleElementClick(el.id)}
                        hitStrokeWidth={10}
                      />
                      {terminals}
                    </Group>
                  );
                }
                if (el.type === 'resistor') {
                  const angle = Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI);
                  return (
                    <Group 
                      key={el.id} 
                      draggable={isSelectMode}
                      onDragEnd={(e) => handleDragEnd(el.id, e)}
                    >
                      <Line points={el.points} stroke="#141414" strokeWidth={1} dash={[5, 5]} opacity={0.5} />
                      <Group x={midX} y={midY} rotation={angle}>
                        <Rect 
                          x={-20} 
                          y={-10} 
                          width={40} 
                          height={20} 
                          fill="white" 
                          stroke={isSelected ? "#3b82f6" : "#141414"} 
                          strokeWidth={2}
                          onClick={() => handleElementClick(el.id)}
                        />
                      </Group>
                      <Text 
                        x={midX - 25} 
                        y={midY - 35} 
                        text={`${el.label}: ${el.value}Ω`} 
                        fontSize={10} 
                        fontFamily="monospace" 
                        fill={isSelected ? "#3b82f6" : "#141414"}
                        fontStyle="bold"
                        align="center"
                      />
                      {terminals}
                    </Group>
                  );
                }
                if (el.type === 'voltage') {
                  return (
                    <Group 
                      key={el.id} 
                      draggable={isSelectMode}
                      onDragEnd={(e) => handleDragEnd(el.id, e)}
                    >
                      <Line points={el.points} stroke="#141414" strokeWidth={1} dash={[5, 5]} opacity={0.5} />
                      <Circle 
                        x={midX} 
                        y={midY} 
                        radius={15} 
                        fill="white" 
                        stroke={isSelected ? "#3b82f6" : "#141414"} 
                        strokeWidth={2}
                        onClick={() => handleElementClick(el.id)}
                      />
                      <Text 
                        x={midX - 15} 
                        y={midY - 35} 
                        text={`${el.label}: ${el.value}V`} 
                        fontSize={10} 
                        fontFamily="monospace" 
                        fill={isSelected ? "#3b82f6" : "#141414"}
                        fontStyle="bold"
                      />
                      {terminals}
                    </Group>
                  );
                }
                return null;
              })}

          {isDrawing && (
            <Line points={currentPoints} stroke="#141414" strokeWidth={1} dash={[5, 5]} opacity={0.5} />
          )}

          {/* Remote Cursors */}
          {Object.entries(remoteCursors).map(([id, cursor]) => (
             <Group key={id} x={cursor.x} y={cursor.y}>
                <Circle radius={3} fill="blue" />
                <Text 
                  text={cursor.name} 
                  fontSize={8} 
                  fontFamily="monospace" 
                  y={5} 
                  fill="blue" 
                />
             </Group>
          ))}
        </Layer>
      </Stage>

      {selectedId && (
        <div className="absolute top-4 left-4 bg-white border border-[#141414] p-4 shadow-lg z-20 space-y-3 w-48">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-mono uppercase tracking-widest font-bold">
              {elements.find(el => el.id === selectedId)?.label}
            </span>
            <button onClick={() => removeElement(selectedId)} className="text-red-500 hover:bg-red-50 p-1 rounded">
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
          {elements.find(el => el.id === selectedId)?.type !== 'wire' && (
            <div className="space-y-1">
              <label className="text-[8px] font-mono uppercase opacity-40">Value ({elements.find(el => el.id === selectedId)?.type === 'resistor' ? '0.01Ω - 10MΩ' : '0V - 1000V'})</label>
              <div className="flex items-center gap-2">
                <input 
                  type="number"
                  step="any"
                  value={elements.find(el => el.id === selectedId)?.value || 0}
                  onChange={(e) => updateElementValue(selectedId, parseFloat(e.target.value) || 0)}
                  className="w-full bg-transparent border-b border-[#141414] font-mono text-xs focus:ring-0 p-1"
                />
                <span className="text-[10px] font-mono">
                  {elements.find(el => el.id === selectedId)?.type === 'resistor' ? 'Ω' : 'V'}
                </span>
              </div>
            </div>
          )}
          <button 
            onClick={() => {
              const el = elements.find(e => e.id === selectedId);
              if (el) {
                setQuery(`Tell me about ${el.label}. What is its role in this circuit?`);
                runCalculation(`Tell me about ${el.label}. What is its role in this circuit?`);
              }
            }}
            className="w-full py-1 border border-[#141414] text-[#141414] text-[8px] font-mono uppercase tracking-widest flex items-center justify-center gap-1 hover:bg-[#141414] hover:text-white transition-colors"
          >
            <Sparkles className="w-2 h-2" /> Ask AI
          </button>
          <button 
            onClick={() => setSelectedId(null)}
            className="w-full py-1 bg-[#141414] text-white text-[8px] font-mono uppercase tracking-widest"
          >
            Done
          </button>
        </div>
      )}

      {showPrompt && (
            <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center p-6 z-10">
              <div className="w-full max-w-lg bg-white border border-[#141414] p-6 shadow-2xl space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="font-serif italic text-lg">Circuit Analysis</h4>
                  <button onClick={() => setShowPrompt(false)} className="text-xs font-mono uppercase opacity-40 hover:opacity-100">Close</button>
                </div>
                
                {!result ? (
                  <div className="space-y-4">
                    <p className="text-xs font-mono uppercase tracking-widest opacity-60">What would you like to calculate for this circuit?</p>
                    <div className="flex gap-2">
                      <input 
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="e.g. Total resistance, current through R1..."
                        className="flex-1 bg-transparent border-b border-[#141414] font-mono text-sm focus:ring-0 p-2"
                        onKeyDown={(e) => e.key === 'Enter' && runCalculation()}
                      />
                      <button 
                        onClick={() => runCalculation()}
                        disabled={isCalculating || !query.trim()}
                        className="p-2 bg-[#141414] text-white disabled:opacity-50"
                      >
                        {isCalculating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="max-h-60 overflow-y-auto font-mono text-xs leading-relaxed p-4 bg-[#141414]/5 border border-[#141414]/10">
                      {result}
                    </div>
                    <button 
                      onClick={() => { setResult(null); setQuery(''); }}
                      className="w-full py-2 bg-[#141414] text-white text-[10px] font-mono uppercase tracking-widest"
                    >
                      New Calculation
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="absolute bottom-4 right-4 text-[10px] font-mono uppercase tracking-widest opacity-40 pointer-events-none">
          {selectedTool === 'select' ? 'Click element to remove' : 'Click and drag to draw'}
        </div>
      </div>

      <div className="p-4 border border-[#141414] bg-[#141414]/5 text-[10px] font-mono uppercase tracking-widest">
        Note: The AI analyzes your drawing based on component positions and values.
      </div>
    </div>
  );
}

