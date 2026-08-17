import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Calculator from './components/Calculator';
import MobileHome from './components/MobileHome';
import { CalcMode, EngineeringBranch } from './types';
import { Menu, Settings as SettingsIcon, ChevronLeft, Briefcase, Clock } from 'lucide-react';
import { haptic } from './lib/utils';
import SettingsModal from './components/SettingsModal';
import SearchBar from './components/SearchBar';
import { useSettings } from './context/SettingsContext';
import HistorySidebar from './components/HistorySidebar';
import { HistoryItem } from './lib/history';

export default function App() {
  const { settings } = useSettings();
  const [currentMode, setCurrentMode] = useState<CalcMode>('scan');
  const [activeBranch, setActiveBranch] = useState<EngineeringBranch>('general');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [initialGraphInput, setInitialGraphInput] = useState<string | null>(null);
  const [initialCalcValue, setInitialCalcValue] = useState<string | null>(null);
  const [initialCalcState, setInitialCalcState] = useState<any>(null);

  useEffect(() => {
    if (window.innerWidth < 768) {
      setCurrentMode('home');
    } else {
      setIsHistoryOpen(true); // Open history by default on desktop
    }
  }, []);

  const handleSelectHistory = (item: HistoryItem) => {
    setCurrentMode(item.type);
    if (item.type === 'graphing') {
      setInitialGraphInput(typeof item.content === 'string' ? item.content : null);
    } else if (item.type === 'matrix' || item.type === 'vectors' || item.type === 'distribution') {
      try {
        setInitialCalcState(typeof item.content === 'string' ? JSON.parse(item.content) : item.content);
      } catch {
        setInitialCalcState(item.content);
      }
    } else {
      setInitialCalcValue(typeof item.content === 'string' ? item.content : null);
    }
  };

  useEffect(() => {
    if (settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings.theme]);

  const handlePlot = (equation: string) => {
    setInitialGraphInput(equation);
    setCurrentMode('graphing');
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] font-sans selection:bg-[var(--text-primary)] selection:text-[var(--bg-primary)]">
      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between p-4 border-b border-[var(--border-primary)] bg-[var(--bg-primary)] sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-[var(--text-primary)] rounded-full" />
          <h1 className="font-serif italic text-lg cursor-pointer" onClick={() => {
            haptic('medium');
            setCurrentMode('home');
          }}>Engineering Companion</h1>
        </div>
        <div className="flex items-center gap-1">
          <SearchBar activeBranch={activeBranch} onSelect={setCurrentMode} isMobile={true} />
          <button 
            onClick={() => {
              haptic('light');
              setIsHistoryOpen(!isHistoryOpen);
            }}
            className="p-2 hover:bg-[var(--accent-muted)] rounded-full transition-colors md:hidden"
          >
            <Clock className="w-5 h-5" />
          </button>
          <button 
            onClick={() => {
              haptic('light');
              setIsSettingsOpen(true);
            }}
            className="p-2 hover:bg-[var(--accent-muted)] rounded-full transition-colors"
          >
            <SettingsIcon className="w-5 h-5" />
          </button>
          {currentMode !== 'home' && (
            <button 
              onClick={() => {
                haptic('light');
                setIsSidebarOpen(true);
              }}
              className="p-2 hover:bg-[var(--accent-muted)] rounded-full transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>
          )}
        </div>
      </header>

      <div className="flex h-[calc(100vh-65px)] md:h-screen overflow-hidden">
        {currentMode !== 'home' && !isSidebarCollapsed && (
          <Sidebar 
            currentMode={currentMode} 
            activeBranch={activeBranch}
            setBranch={setActiveBranch}
            setMode={(mode) => {
              setCurrentMode(mode);
              setIsSidebarOpen(false);
            }} 
            isOpen={isSidebarOpen}
            onClose={() => setIsSidebarOpen(false)}
          />
        )}
        
        <main className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-10 relative">
          <div className="max-w-6xl mx-auto h-full flex flex-col">
            {currentMode !== 'home' && (
              <header className="hidden md:flex justify-between items-start mb-8 shrink-0">
                <div className="flex items-start gap-4">
                  <button 
                    onClick={() => {
                      haptic('light');
                      setIsSidebarCollapsed(!isSidebarCollapsed);
                    }}
                    className="p-2 border border-[var(--border-primary)] hover:bg-[var(--accent-muted)] transition-colors mt-1"
                    title={isSidebarCollapsed ? "Show Menu" : "Hide Menu"}
                  >
                    <Menu className="w-4 h-4" />
                  </button>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-2 h-2 bg-[var(--text-primary)] rounded-full" />
                      <span className="text-[10px] font-mono uppercase tracking-widest opacity-50">System Status: Nominal</span>
                    </div>
                    <h1 className="font-serif italic text-4xl cursor-pointer" onClick={() => {
                      haptic('medium');
                      setCurrentMode('home');
                    }}>Engineering Companion</h1>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="hidden md:block">
                    <SearchBar activeBranch={activeBranch} onSelect={setCurrentMode} />
                  </div>
                  <button 
                    onClick={() => {
                      haptic('light');
                      setIsSettingsOpen(true);
                    }}
                    className="p-2 hover:bg-[var(--accent-muted)] rounded-full transition-colors flex flex-col items-center gap-1 group"
                  >
                    <SettingsIcon className="w-5 h-5 opacity-40 group-hover:opacity-100 transition-opacity" />
                    <span className="text-[7px] font-mono uppercase tracking-tighter opacity-0 group-hover:opacity-40 transition-opacity">Settings</span>
                  </button>
                  <button 
                    onClick={() => {
                      haptic('light');
                      setIsHistoryOpen(!isHistoryOpen);
                    }}
                    className="p-2 hover:bg-[var(--accent-muted)] rounded-full transition-colors flex flex-col items-center gap-1 group"
                  >
                    <Clock className="w-5 h-5 opacity-40 group-hover:opacity-100 transition-opacity" />
                    <span className="text-[7px] font-mono uppercase tracking-tighter opacity-0 group-hover:opacity-40 transition-opacity">History</span>
                  </button>
                  <div className="text-right">
                    <div className="text-[10px] font-mono uppercase tracking-widest opacity-40">Engineering & Applied Science</div>
                    <div className="text-[10px] font-mono uppercase tracking-widest opacity-40">Branch: {activeBranch.toUpperCase()}</div>
                  </div>
                </div>
              </header>
            )}

            {currentMode === 'home' ? (
              <MobileHome 
                onSelect={setCurrentMode} 
                activeBranch={activeBranch}
                setBranch={setActiveBranch}
              />
            ) : (
              <Calculator 
                mode={currentMode} 
                onModeChange={setCurrentMode}
                onPlot={handlePlot}
                initialGraphInput={initialGraphInput}
                initialValue={initialCalcValue}
                initialState={initialCalcState}
              />
            )}
          </div>
        </main>
        
        <HistorySidebar onSelectHistory={handleSelectHistory} isOpen={isHistoryOpen} onClose={() => setIsHistoryOpen(false)} />
      </div>

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
      />
    </div>
  );
}
