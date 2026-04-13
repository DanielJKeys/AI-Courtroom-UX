import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Gavel, 
  Scale, 
  ShieldAlert, 
  User, 
  MessageSquare, 
  Play, 
  RotateCcw, 
  ChevronRight,
  History,
  Info,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { CaseRecord, Argument, Ruling, SimulationState, AgentRole, TrainingData } from './types';
import { HISTORICAL_CASES } from './data/cases';
import { generateArgument, generateRuling } from './services/ai';

export default function App() {
  const [state, setState] = useState<SimulationState>({
    currentCase: HISTORICAL_CASES[0],
    transcript: [],
    ruling: null,
    status: 'idle',
    currentTurn: 0,
    activeAgent: 'prosecutor',
    isAutoPlaying: false,
  });

  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CaseRecord[]>([]);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [state.transcript]);

  const startSimulation = (selectedCase: CaseRecord, autoPlay = false) => {
    setState({
      currentCase: selectedCase,
      transcript: [],
      ruling: null,
      status: 'debating',
      currentTurn: 1,
      activeAgent: 'prosecutor',
      isAutoPlaying: autoPlay,
    });
  };

  useEffect(() => {
    if (state.status === 'debating' && state.isAutoPlaying && !isLoading) {
      const timer = setTimeout(() => {
        handleNextTurn();
      }, 1500); // Delay between turns for readability
      return () => clearTimeout(timer);
    }
  }, [state.status, state.isAutoPlaying, state.currentTurn, isLoading]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsLoading(true);
    try {
      const { searchCases } = await import('./services/courtListener');
      const results = await searchCases(searchQuery);
      setSearchResults(results);
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveTrainingData = () => {
    if (!state.currentCase || !state.ruling) return;

    const historicalOutcome = state.currentCase.actualOutcome;
    const judgeVerdict = state.ruling.verdict;
    
    const trainingData: TrainingData = {
      caseId: state.currentCase.id,
      caseTitle: state.currentCase.title,
      transcript: state.transcript,
      ruling: state.ruling,
      historicalOutcome,
      rewards: {
        prosecutor: judgeVerdict === 'prosecution' ? 1 : 0,
        defense: judgeVerdict === 'defense' ? 1 : 0,
        judge: (judgeVerdict === 'prosecution' && historicalOutcome.includes('prosecution')) || 
               (judgeVerdict === 'defense' && historicalOutcome.includes('defense')) ? 1 : -1
      },
      timestamp: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(trainingData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `training_data_${state.currentCase.id}_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleNextTurn = async () => {
    if (!state.currentCase || state.status !== 'debating') return;
    
    setIsLoading(true);
    try {
      const role = state.activeAgent as 'prosecutor' | 'defense';
      const content = await generateArgument(
        role,
        state.currentCase,
        state.transcript,
        state.currentTurn
      );

      const newArgument: Argument = {
        role,
        content,
        turnNumber: state.currentTurn,
      };

      const nextTurn = state.currentTurn + 1;
      const nextAgent: AgentRole = role === 'prosecutor' ? 'defense' : 'prosecutor';
      
      // Limit to 6 turns for demo purposes (3 each)
      const isDebateOver = nextTurn > 6;

      setState(prev => ({
        ...prev,
        transcript: [...prev.transcript, newArgument],
        currentTurn: nextTurn,
        activeAgent: isDebateOver ? 'judge' : nextAgent,
        status: isDebateOver ? 'judging' : 'debating',
      }));

      if (isDebateOver) {
        await handleJudgeRuling([...state.transcript, newArgument]);
      }
    } catch (error) {
      console.error("Simulation error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleJudgeRuling = async (finalTranscript: Argument[]) => {
    if (!state.currentCase) return;
    setIsLoading(true);
    try {
      const ruling = await generateRuling(state.currentCase, finalTranscript);
      setState(prev => ({
        ...prev,
        ruling,
        status: 'finished',
        activeAgent: 'judge'
      }));
    } catch (error) {
      console.error("Ruling error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const resetSimulation = () => {
    setState(prev => ({
      ...prev,
      transcript: [],
      ruling: null,
      status: 'idle',
      currentTurn: 0,
      activeAgent: 'prosecutor',
    }));
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row overflow-hidden">
      {/* Sidebar - Case Selection */}
      <aside className="w-full lg:w-80 bg-slate-900 border-r border-slate-800 p-6 flex flex-col gap-6 overflow-y-auto">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-legal-gold/20 rounded-lg">
            <Gavel className="w-6 h-6 text-legal-gold" />
          </div>
          <h1 className="text-xl font-serif font-bold text-white tracking-tight">AI Courtroom</h1>
        </div>

        <div className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
            <History className="w-4 h-4" /> Historical Cases
          </h2>

          {/* Search Form */}
          <form onSubmit={handleSearch} className="relative">
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search CourtListener..."
              className="w-full bg-slate-800 border border-slate-700 rounded-lg py-2 px-3 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-legal-gold transition-all"
            />
            <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-legal-gold">
              <ChevronRight className="w-4 h-4" />
            </button>
          </form>

          <div className="space-y-2">
            {(searchResults.length > 0 ? searchResults : HISTORICAL_CASES).map((c) => (
              <button
                key={c.id}
                onClick={() => startSimulation(c, true)}
                className={`w-full text-left p-4 rounded-xl transition-all border ${
                  state.currentCase?.id === c.id 
                    ? 'bg-legal-gold/10 border-legal-gold/50 shadow-lg shadow-legal-gold/5' 
                    : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'
                }`}
              >
                <div className="text-sm font-medium text-white mb-1 line-clamp-1">{c.title}</div>
                <div className="text-xs text-slate-400">{c.year} • {c.domain}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-auto pt-6 border-t border-slate-800 space-y-6">
          {state.currentCase && (
            <div className="p-4 bg-slate-800/30 rounded-xl border border-slate-700/50">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-2 flex items-center gap-2">
                <Info className="w-4 h-4" /> Case Facts
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed italic">
                "{state.currentCase.factsSummary}"
              </p>
            </div>
          )}
          
          <div className="px-2">
            <p className="text-[10px] text-slate-600 leading-tight">
              DISCLAIMER: This is an AI simulation for educational purposes. Arguments and rulings are generated by LLMs and do not constitute legal advice or actual judicial precedent.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Courtroom Area */}
      <main className="flex-1 flex flex-col bg-legal-dark relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none">
          <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(#d4af37 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
        </div>
        {/* Header / Status */}
        <header className="h-20 border-b border-slate-800 flex items-center justify-between px-8 bg-slate-900/50 backdrop-blur-md z-10">
          <div className="flex items-center gap-4">
            <div className="flex flex-col">
              <span className="text-xs font-bold uppercase tracking-widest text-legal-gold">Current Case</span>
              <span className="text-lg font-serif font-bold text-white">{state.currentCase?.title || 'Select a Case'}</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {state.status === 'idle' ? (
              <button 
                onClick={() => state.currentCase && startSimulation(state.currentCase, true)}
                className="flex items-center gap-2 px-6 py-2.5 bg-legal-gold hover:bg-legal-brass text-legal-dark font-bold rounded-full transition-all transform hover:scale-105 active:scale-95 shadow-lg shadow-legal-gold/20"
              >
                <Play className="w-4 h-4 fill-current" /> Play Court
              </button>
            ) : (
              <button 
                onClick={resetSimulation}
                className="flex items-center gap-2 px-6 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-full transition-all border border-slate-700"
              >
                <RotateCcw className="w-4 h-4" /> Reset
              </button>
            )}
          </div>
        </header>

        {/* Result at the Top when finished */}
        <AnimatePresence>
          {state.status === 'finished' && state.ruling && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-slate-900 border-b border-legal-gold/30 overflow-hidden"
            >
              <div className="max-w-4xl mx-auto p-6 flex items-center justify-between gap-8">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-legal-gold/20 rounded-full">
                    <Scale className="w-6 h-6 text-legal-gold" />
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-legal-gold">Verdict Issued</div>
                    <div className={`text-2xl font-serif font-bold uppercase ${
                      state.ruling.verdict === 'prosecution' ? 'text-blue-400' : 'text-red-400'
                    }`}>
                      {state.ruling.verdict} Wins
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <button
                    onClick={saveTrainingData}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-lg border border-slate-700 transition-all"
                  >
                    <MessageSquare className="w-4 h-4" /> Save Training Data
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Agents Visual Representation */}
        <div className="grid grid-cols-3 gap-4 p-8 bg-gradient-to-b from-slate-900/30 to-transparent">
          <AgentCard 
            role="prosecutor" 
            isActive={state.activeAgent === 'prosecutor'} 
            isThinking={isLoading && state.activeAgent === 'prosecutor'}
          />
          <AgentCard 
            role="judge" 
            isActive={state.activeAgent === 'judge'} 
            isThinking={isLoading && state.activeAgent === 'judge'}
          />
          <AgentCard 
            role="defense" 
            isActive={state.activeAgent === 'defense'} 
            isThinking={isLoading && state.activeAgent === 'defense'}
          />
        </div>

        {/* Transcript Area */}
        <div className="flex-1 overflow-y-auto p-8 space-y-6 scrollbar-hide">
          <AnimatePresence mode="popLayout">
            {state.transcript.map((arg, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className={`flex ${arg.role === 'prosecutor' ? 'justify-start' : 'justify-end'}`}
              >
                <div className={`max-w-[80%] p-6 rounded-2xl shadow-xl border ${
                  arg.role === 'prosecutor' 
                    ? 'bg-slate-800 border-slate-700 rounded-tl-none' 
                    : 'bg-slate-800/40 border-slate-700 rounded-tr-none'
                }`}>
                  <div className="flex items-center gap-2 mb-3">
                    <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded ${
                      arg.role === 'prosecutor' ? 'bg-blue-500/20 text-blue-400' : 'bg-red-500/20 text-red-400'
                    }`}>
                      {arg.role}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">Turn {arg.turnNumber}</span>
                  </div>
                  <p className="text-slate-200 leading-relaxed text-sm font-sans">
                    {arg.content}
                  </p>
                </div>
              </motion.div>
            ))}

            {state.ruling && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex justify-center py-12"
              >
                <div className="max-w-2xl w-full bg-slate-900 border-2 border-legal-gold rounded-3xl p-8 shadow-2xl shadow-legal-gold/10 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <Gavel className="w-24 h-24 text-legal-gold" />
                  </div>
                  
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-legal-gold rounded-full">
                      <Scale className="w-6 h-6 text-legal-dark" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-serif font-bold text-white">Final Verdict</h3>
                      <p className="text-xs font-bold uppercase tracking-widest text-legal-gold">The Court has ruled</p>
                    </div>
                  </div>

                  <div className="mb-8">
                    <div className="text-sm text-slate-400 mb-2 uppercase tracking-widest font-bold">Ruling in favor of:</div>
                    <div className={`text-4xl font-serif font-bold uppercase ${
                      state.ruling.verdict === 'prosecution' ? 'text-blue-400' : 'text-red-400'
                    }`}>
                      {state.ruling.verdict}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="text-sm text-slate-400 uppercase tracking-widest font-bold">Rationale:</div>
                    <p className="text-slate-200 leading-relaxed italic border-l-4 border-legal-gold pl-6 py-2">
                      {state.ruling.rationale}
                    </p>
                  </div>

                  <div className="mt-10 pt-8 border-t border-slate-800 flex flex-col sm:flex-row gap-6 items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-slate-800 rounded-lg">
                        <History className="w-5 h-5 text-slate-400" />
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Historical Outcome</div>
                        <div className="text-sm text-white font-medium">
                          {state.currentCase?.actualOutcome.replace('_', ' ')}
                        </div>
                      </div>
                    </div>

                    {state.ruling.verdict === (state.currentCase?.actualOutcome.includes('prosecution') ? 'prosecution' : 'defense') ? (
                      <div className="flex items-center gap-2 text-green-400 bg-green-400/10 px-4 py-2 rounded-full border border-green-400/20">
                        <CheckCircle2 className="w-4 h-4" />
                        <span className="text-xs font-bold uppercase tracking-widest">Matches History</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-amber-400 bg-amber-400/10 px-4 py-2 rounded-full border border-amber-400/20">
                        <AlertCircle className="w-4 h-4" />
                        <span className="text-xs font-bold uppercase tracking-widest">Diverges from History</span>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={transcriptEndRef} />
        </div>

        {/* Controls Overlay */}
        {state.status === 'debating' && (
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20">
            <button
              onClick={handleNextTurn}
              disabled={isLoading}
              className={`flex items-center gap-3 px-8 py-4 bg-white text-legal-dark font-bold rounded-full shadow-2xl transition-all transform hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${
                isLoading ? 'animate-pulse' : ''
              }`}
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-legal-dark border-t-transparent rounded-full animate-spin" />
                  Counsel is thinking...
                </>
              ) : (
                <>
                  Next Argument
                  <ChevronRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

function AgentCard({ role, isActive, isThinking }: { role: AgentRole, isActive: boolean, isThinking: boolean }) {
  const getIcon = () => {
    switch (role) {
      case 'prosecutor': return <ShieldAlert className="w-8 h-8" />;
      case 'defense': return <User className="w-8 h-8" />;
      case 'judge': return <Gavel className="w-8 h-8" />;
    }
  };

  const getColor = () => {
    switch (role) {
      case 'prosecutor': return 'text-blue-400';
      case 'defense': return 'text-red-400';
      case 'judge': return 'text-legal-gold';
    }
  };

  return (
    <motion.div 
      animate={{ 
        scale: isActive ? 1.05 : 1,
        opacity: isActive ? 1 : 0.6
      }}
      className={`relative flex flex-col items-center p-6 rounded-2xl border-2 transition-all ${
        isActive 
          ? 'bg-slate-800/80 border-legal-gold shadow-lg shadow-legal-gold/10' 
          : 'bg-slate-900/40 border-slate-800'
      }`}
    >
      {isActive && (
        <motion.div 
          layoutId="active-glow"
          className="absolute inset-0 bg-legal-gold/5 rounded-2xl blur-xl"
        />
      )}
      
      <div className={`mb-4 p-4 rounded-full bg-slate-900 border border-slate-700 ${getColor()} ${isThinking ? 'animate-bounce' : ''}`}>
        {getIcon()}
      </div>
      
      <div className="text-center">
        <div className={`text-[10px] font-bold uppercase tracking-widest mb-1 ${getColor()}`}>
          {role}
        </div>
        <div className="text-sm font-serif font-bold text-white capitalize">
          {role === 'judge' ? 'Honorable Justice' : `Counsel for ${role}`}
        </div>
      </div>

      {isThinking && (
        <div className="mt-4 flex gap-1">
          <motion.div animate={{ opacity: [0.2, 1, 0.2] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 bg-legal-gold rounded-full" />
          <motion.div animate={{ opacity: [0.2, 1, 0.2] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 bg-legal-gold rounded-full" />
          <motion.div animate={{ opacity: [0.2, 1, 0.2] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 bg-legal-gold rounded-full" />
        </div>
      )}
    </motion.div>
  );
}
