import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LogOut, Timer, Hash, Layers, Trophy, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useGameStore } from '../store/gameStore';
import DrawingBoard from './DrawingBoard';
import ChatPanel from './ChatPanel';
import PlayerList from './PlayerList';
import { cn } from '../lib/utils';

export default function GameUI() {
  const { room, player, startGame, selectWord, leaveRoom, notifications } = useGameStore();

  const isHost = player?.isHost;
  const gameState = room?.gameState;

  useEffect(() => {
    if (gameState?.status === 'GAME_OVER') {
       confetti({
         particleCount: 150,
         spread: 70,
         origin: { y: 0.6 }
       });
    }
  }, [gameState?.status]);

  if (!room || !player) return null;

  const renderNotifications = () => (
    <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[100] flex flex-col items-center gap-3 pointer-events-none w-full max-w-md px-4">
      <AnimatePresence>
        {notifications.map((n) => (
          <motion.div
            key={n.id}
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className={cn(
              "flex items-center gap-3 px-6 py-3 rounded-2xl shadow-2xl border backdrop-blur-md",
              n.type === 'success' 
                ? "bg-green-500/20 border-green-500/30 text-green-400" 
                : "bg-red-500/20 border-red-500/30 text-red-400"
            )}
          >
            {n.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span className="text-sm font-black uppercase tracking-wider">{n.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );

  const renderOverlay = () => {
    switch (gameState?.status) {
      case 'LOBBY':
        return (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          >
            <div className="glass rounded-[2.5rem] p-10 max-w-sm w-full text-center space-y-8 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 to-purple-600" />
              
              <button 
                onClick={leaveRoom}
                className="absolute top-6 left-6 p-2 text-slate-500 hover:text-white transition-colors"
                title="Back to menu"
              >
                <ArrowLeft size={24} />
              </button>
              
              <div className="space-y-2">
                <h2 className="text-3xl font-black text-white uppercase tracking-tighter">Waiting Room</h2>
                <p className="text-slate-500 font-bold uppercase tracking-[0.2em] text-[10px]">Invite your crew to join</p>
              </div>
              
              <div className="bg-black/40 border border-white/5 p-8 rounded-3xl relative group">
                <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.3em] mb-2">Room Code</p>
                <p className="text-4xl font-black text-white tracking-[0.4em] font-mono">{room.id}</p>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(room.id);
                    // Minimalist alert or dynamic feedback could go here
                  }}
                  className="absolute bottom-2 right-4 text-[10px] text-indigo-400 font-bold opacity-0 group-hover:opacity-100 transition-opacity hover:underline cursor-pointer"
                >
                  COPY CODE
                </button>
              </div>

              {isHost ? (
                <button
                  onClick={startGame}
                  disabled={room.players.length < 2}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black py-5 rounded-2xl shadow-xl shadow-indigo-600/30 transition-all disabled:opacity-50 uppercase tracking-widest text-sm"
                >
                  {room.players.length < 2 ? 'Need 2+ Players' : 'Engage Canvas'}
                </button>
              ) : (
                <div className="p-5 bg-indigo-500/5 rounded-2xl border border-indigo-500/10">
                   <p className="text-indigo-400 font-black text-xs animate-pulse uppercase tracking-[0.2em]">Waiting for host...</p>
                </div>
              )}
            </div>
          </motion.div>
        );

      case 'WORD_SELECTION':
        if (isHost) {
          return (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }}
              className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
            >
              <div className="glass rounded-[2.5rem] p-8 max-w-2xl w-full text-center space-y-8 shadow-2xl relative">
                <div className="absolute top-0 inset-x-0 h-1 bg-indigo-500" />
                <div className="space-y-1">
                   <h2 className="text-3xl font-black text-white uppercase tracking-tighter italic">Select Subject</h2>
                   <p className="text-indigo-400 font-mono font-bold uppercase text-[10px] tracking-[0.3em]">Directory: 50 Samples • Time: {gameState.timer}s</p>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-h-[50vh] overflow-y-auto pr-4">
                  {gameState.wordsToSelect?.map((word) => (
                    <button
                      key={word}
                      onClick={() => selectWord(word)}
                      className="bg-black/40 hover:bg-indigo-600 text-white font-bold py-4 px-2 rounded-2xl border border-white/5 transition-all hover:scale-[1.02] uppercase tracking-wide text-[10px]"
                    >
                      {word}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          );
        }
        return null;

      case 'ROUND_END':
        return (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md"
          >
             <div className="text-center space-y-6">
                <p className="text-slate-500 font-black tracking-[0.5em] uppercase text-xs">Transmission Ended</p>
                <div className="space-y-2">
                   <p className="text-[10px] font-bold text-indigo-400/60 uppercase tracking-widest">Secret word was</p>
                   <p className="text-7xl font-black text-white uppercase tracking-tighter italic">{gameState.currentWord}</p>
                </div>
                <div className="inline-flex items-center gap-3 bg-white/5 px-6 py-2 rounded-full border border-white/5">
                  <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                  <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest">Next Phase in {gameState.timer}s</p>
                </div>
             </div>
          </motion.div>
        );

      case 'GAME_OVER':
        const winner = [...room.players].sort((a,b) => b.score - a.score)[0];
        return (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-lg p-4"
          >
             <div className="glass rounded-[3rem] p-12 max-w-md w-full text-center space-y-10 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500" />
                
                <div className="space-y-6">
                   <div className="inline-flex items-center justify-center w-28 h-28 bg-indigo-500/10 rounded-full border-4 border-indigo-500/20 shadow-[0_0_50px_rgba(99,102,241,0.3)]">
                      <Trophy size={56} className="text-indigo-400" />
                   </div>
                   <div className="space-y-2">
                      <h2 className="text-4xl font-black text-white uppercase italic tracking-tighter">Grand Champion</h2>
                      <div className="bg-indigo-600/10 border border-indigo-500/20 px-6 py-3 rounded-2xl inline-block">
                        <p className="text-white font-black text-2xl uppercase tracking-wider">{winner.username} {winner.avatar}</p>
                      </div>
                   </div>
                </div>

                <div className="space-y-3">
                   <p className="text-slate-600 font-black uppercase tracking-[0.3em] text-[9px] mb-4">Hall of Fame</p>
                   {room.players.sort((a,b) => b.score - a.score).slice(0, 3).map((p, idx) => (
                      <div key={p.id} className="flex items-center justify-between p-4 bg-black/20 rounded-2xl border border-white/5">
                         <div className="flex items-center gap-4">
                            <span className="text-[10px] font-black text-slate-700">0{idx+1}</span>
                            <span className="font-bold text-slate-200">{p.username}</span>
                         </div>
                         <span className="font-black text-indigo-400 tracking-wider">{p.score}</span>
                      </div>
                   ))}
                </div>

                <button
                  onClick={leaveRoom}
                  className="w-full bg-white text-black font-black py-5 rounded-2xl hover:bg-slate-200 transition-all flex items-center justify-center gap-3 uppercase tracking-widest text-sm"
                >
                  <LogOut size={20} />
                  Exit Studio
                </button>
             </div>
          </motion.div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="h-screen bg-[#05030d] text-slate-100 overflow-hidden flex flex-col p-6 gap-6 relative font-sans">
      <AnimatePresence>
        {renderOverlay()}
      </AnimatePresence>
      
      {renderNotifications()}

      {/* Header */}
      <header className="flex items-center justify-between gap-6 h-16 shrink-0">
        <div className="flex items-center gap-5">
           <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center font-black text-2xl shadow-lg rotate-3">
             S
           </div>
           <div>
              <h1 className="text-2xl font-bold tracking-tight text-white leading-none">
                Scribble<span className="text-indigo-400">Art</span>
              </h1>
              <div className="flex items-center gap-2 mt-1.5 font-mono text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                 <span>#SB-{room.id}</span>
                 <div className="w-1 h-1 bg-slate-800 rounded-full" />
                 <span>ROUND {gameState?.round}/{gameState?.totalRounds}</span>
              </div>
           </div>
        </div>

        {/* Word Clue Center */}
        <div className="flex-1 flex items-center justify-center">
           <div className="bg-black/40 px-10 py-3 rounded-[1.5rem] border border-white/5 flex items-center gap-1 shadow-inner">
             {gameState?.status === 'DRAWING' ? (
                isHost ? (
                  <span className="text-indigo-400 font-black text-3xl uppercase tracking-wider italic">{gameState.currentWord}</span>
                ) : (
                  gameState.wordClue.split(' ').map((char, i) => (
                    <span key={i} className={cn(
                      "inline-block border-b-4 border-indigo-500/50 min-w-[2rem] text-center font-black text-3xl mx-1",
                      char === '_' ? "text-transparent opacity-20 border-indigo-500/20" : "text-white border-indigo-500"
                    )}>
                      {char === '_' ? '?' : char}
                    </span>
                  ))
                )
             ) : (
                <div className="flex gap-2">
                   {[1,2,3,4,5].map(i => <div key={i} className="w-8 h-1 bg-slate-800 rounded-full" />)}
                </div>
             )}
           </div>
        </div>

        <div className="flex items-center gap-8">
           <div className="flex flex-col items-end">
              <span className={cn(
                "text-4xl leading-none font-black font-mono transition-colors",
                gameState?.timer && gameState.timer <= 10 ? "text-red-500 animate-pulse" : "text-indigo-400"
              )}>
                {String(gameState?.timer || 0).padStart(2, '0')}
              </span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold mt-1">Seconds</span>
           </div>
           
           <button 
             onClick={leaveRoom}
             className="px-5 py-3 bg-red-500/5 hover:bg-red-500/10 text-red-500/50 hover:text-red-400 rounded-2xl border border-red-500/10 hover:border-red-500/30 font-bold text-xs transition-all uppercase tracking-widest"
           >
             Exit
           </button>
        </div>
      </header>

      {/* Main Grid */}
      <main className="flex-1 grid grid-cols-[16rem_1fr_18rem] gap-6 min-h-0 overflow-hidden">
        <div className="h-full min-w-0">
           <PlayerList />
        </div>
        <div className="h-full min-w-0">
           <DrawingBoard isHost={isHost} />
        </div>
        <div className="h-full min-w-0">
           <ChatPanel />
        </div>
      </main>

      <footer className="text-[10px] text-slate-600 font-black uppercase tracking-[0.4em] px-2 flex justify-between items-center">
         <div className="flex gap-6">
            <span>Room Presence: {room.players.length}/8</span>
            <span>Uptime: Verified</span>
         </div>
         <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" />
            <span>Studio Server Optimal</span>
         </div>
      </footer>
    </div>
  );
}
