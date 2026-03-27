import React, { useEffect, useRef, useState } from 'react';
import { Engine } from './simulation/Engine';
import { GamePhase, CONFIG, Difficulty, DIFFICULTY_CONFIGS } from './simulation/types';
import { Ghost, Search, Shield, Timer, Trophy, AlertTriangle, Settings2 } from 'lucide-react';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const [phase, setPhase] = useState<GamePhase>(GamePhase.PREPARATION);
  const [timer, setTimer] = useState<number>(CONFIG.prepTime);
  const [isSpotted, setIsSpotted] = useState<boolean>(false);
  const [gameStarted, setGameStarted] = useState<boolean>(false);
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.MEDIUM);

  useEffect(() => {
    if (!gameStarted) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const engine = new Engine(difficulty);
    engineRef.current = engine;

    let lastTime = performance.now();
    let animationFrameId: number;

    const loop = (currentTime: number) => {
      const dt = currentTime - lastTime;
      lastTime = currentTime;

      engine.update(dt);
      engine.render(ctx);

      setPhase(engine.phase);
      setTimer(Math.max(0, Math.ceil(engine.timer)));
      setIsSpotted(engine.isSpotted);

      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [gameStarted]);

  const handleStart = () => {
    setGameStarted(true);
  };

  const handleReset = () => {
    setGameStarted(false);
    setTimeout(() => setGameStarted(true), 100);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white font-sans selection:bg-green-500/30">
      {/* Header */}
      <header className="border-b border-white/10 p-6 flex items-center justify-between bg-black/50 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-green-500/10 rounded-lg border border-green-500/20">
            <Ghost className="w-6 h-6 text-green-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight uppercase italic">Ghost in the Grid</h1>
            <p className="text-xs text-white/40 font-mono uppercase tracking-widest">Physics-Based AI Simulation</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase tracking-widest text-white/40 mb-1">Current Phase</span>
            <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full border border-white/10">
              {phase === GamePhase.PREPARATION ? (
                <Shield className="w-3 h-3 text-blue-400" />
              ) : (
                <Search className="w-3 h-3 text-red-400" />
              )}
              <span className="text-xs font-bold uppercase tracking-wider">
                {phase === GamePhase.PREPARATION ? 'Preparation' : phase === GamePhase.SEARCH ? 'Search' : 'Simulation Over'}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-end min-w-[140px]">
            <span className="text-[10px] uppercase tracking-widest text-white/40 mb-1">
              {phase === GamePhase.PREPARATION ? 'Prep Phase' : 'Search Phase'}
            </span>
            <div className={`flex items-center gap-2 text-2xl font-mono font-bold transition-colors duration-300 ${phase === GamePhase.SEARCH ? 'text-red-500 animate-pulse' : 'text-green-400'}`}>
              <Timer className={`w-5 h-5 ${phase === GamePhase.SEARCH ? 'animate-spin-slow' : ''}`} />
              {timer}s
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-8 grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar Info */}
        <div className="lg:col-span-1 space-y-6">
          <div className="p-6 bg-white/5 rounded-2xl border border-white/10 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-widest text-white/60">Simulation Status</h2>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-black/40 rounded-xl border border-white/5">
                <span className="text-xs text-white/40 uppercase tracking-wider">Hider Status</span>
                {isSpotted ? (
                  <span className="flex items-center gap-1.5 text-xs font-bold text-red-400 uppercase">
                    <AlertTriangle className="w-3 h-3" /> Spotted
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-xs font-bold text-green-400 uppercase">
                    <Shield className="w-3 h-3" /> Hidden
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between p-3 bg-black/40 rounded-xl border border-white/5">
                <span className="text-xs text-white/40 uppercase tracking-wider">AI Behavior</span>
                <span className="text-xs font-bold text-white/80 uppercase tracking-wider">Emergent</span>
              </div>
            </div>

            {!gameStarted ? (
              <button 
                onClick={handleStart}
                className="w-full py-4 bg-green-500 hover:bg-green-400 text-black font-bold rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 uppercase tracking-widest text-xs"
              >
                Initialize Simulation
              </button>
            ) : (
              <button 
                onClick={handleReset}
                className="w-full py-4 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 uppercase tracking-widest text-xs border border-white/10"
              >
                Reset Grid
              </button>
            )}
          </div>

          <div className="p-6 bg-white/5 rounded-2xl border border-white/10 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-widest text-white/60 flex items-center gap-2">
              <Settings2 className="w-4 h-4" /> Difficulty
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(Difficulty) as Difficulty[]).map((d) => (
                <button
                  key={d}
                  disabled={gameStarted && phase !== GamePhase.OVER}
                  onClick={() => {
                    setDifficulty(d);
                    setTimer(DIFFICULTY_CONFIGS[d].prepTime);
                  }}
                  className={`py-2 text-[10px] font-bold rounded-lg border transition-all ${
                    difficulty === d 
                      ? 'bg-green-500 border-green-500 text-black' 
                      : 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 bg-white/5 rounded-2xl border border-white/10 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-widest text-white/60">Legend</h2>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-[#00FF00] shadow-[0_0_10px_rgba(0,255,0,0.5)]" />
                <span className="text-xs text-white/60 uppercase tracking-wider font-mono">Hider Agent</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-[#FF0000] shadow-[0_0_10px_rgba(255,0,0,0.5)]" />
                <span className="text-xs text-white/60 uppercase tracking-wider font-mono">Seeker Agent</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded bg-[#666666]" />
                <span className="text-xs text-white/60 uppercase tracking-wider font-mono">Movable Tools</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded bg-[#333333]" />
                <span className="text-xs text-white/60 uppercase tracking-wider font-mono">Static Walls</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Simulation Area */}
        <div className="lg:col-span-3 space-y-4">
          <div className="relative aspect-[4/3] bg-black rounded-3xl border border-white/10 overflow-hidden shadow-2xl shadow-green-500/5">
            {!gameStarted && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm p-12 text-center">
                <Ghost className="w-16 h-16 text-green-500 mb-6 animate-pulse" />
                <h2 className="text-3xl font-bold mb-4 uppercase italic tracking-tight">System Ready</h2>
                <p className="text-white/60 max-w-md mb-8 leading-relaxed uppercase tracking-wider text-sm">
                  The grid is initialized. Hider AI will have 20 seconds to manipulate the environment before the Seeker is released.
                </p>
                <button 
                  onClick={handleStart}
                  className="px-12 py-4 bg-green-500 hover:bg-green-400 text-black font-bold rounded-2xl transition-all active:scale-95 uppercase tracking-widest text-sm"
                >
                  Start Simulation
                </button>
              </div>
            )}

            {phase === GamePhase.OVER && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm p-12 text-center">
                <Trophy className={`w-16 h-16 ${isSpotted ? 'text-red-500' : 'text-green-500'} mb-6`} />
                <h2 className="text-3xl font-bold mb-4 uppercase italic tracking-tight">
                  {isSpotted ? 'Seeker Victory' : 'Hider Victory'}
                </h2>
                <p className="text-white/60 max-w-md mb-8 leading-relaxed uppercase tracking-wider text-sm">
                  {isSpotted 
                    ? 'The Hider was spotted within the search window. The Seeker AI successfully navigated the grid.' 
                    : 'The Hider remained hidden throughout the search window. The environment manipulation was successful.'}
                </p>
                <button 
                  onClick={handleReset}
                  className="px-12 py-4 bg-white/10 hover:bg-white/20 text-white font-bold rounded-2xl transition-all active:scale-95 uppercase tracking-widest text-sm border border-white/10"
                >
                  Re-initialize Grid
                </button>
              </div>
            )}

            <canvas 
              ref={canvasRef}
              width={800}
              height={600}
              className="w-full h-full object-contain"
            />
          </div>

          <div className="flex items-center justify-between px-6 py-4 bg-white/5 rounded-2xl border border-white/10">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-[10px] uppercase tracking-widest text-white/40">Engine: Matter.js</span>
              </div>
              <div className="w-px h-4 bg-white/10" />
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase tracking-widest text-white/40">Target FPS: 60</span>
              </div>
            </div>
            <div className="text-[10px] uppercase tracking-widest text-white/20 font-mono">
              Grid Resolution: 40px
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
