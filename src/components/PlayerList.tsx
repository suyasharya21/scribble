import React from 'react';
import { Trophy, Star, Crown, CheckCircle2 } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function PlayerList() {
  const { room, player } = useGameStore();

  const sortedPlayers = [...(room?.players || [])].sort((a, b) => b.score - a.score);

  const getAvatarBg = (idx: number) => {
    const colors = ['bg-indigo-400/20 border-indigo-400', 'bg-green-400/20 border-green-500', 'bg-pink-400/20 border-pink-500', 'bg-blue-400/20 border-blue-500', 'bg-yellow-400/20 border-yellow-500'];
    return colors[idx % colors.length];
  };

  return (
    <div className="flex flex-col h-full gap-3 overflow-hidden">
      <h3 className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-black mb-1 pl-1">Leaderboard</h3>
      
      <div className="flex-1 overflow-y-auto pr-2 space-y-2.5 custom-scrollbar">
        <AnimatePresence>
          {sortedPlayers.map((p, index) => (
            <motion.div
              key={p.id}
              layout
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className={cn(
                "glass flex items-center gap-4 p-3.5 rounded-2xl transition-all border shadow-sm",
                p.id === player?.id ? "border-indigo-500/50 bg-indigo-500/5" : "border-white/5",
                p.lastGuessCorrect && "bg-green-500/10 border-green-500/30",
                !p.lastGuessCorrect && p.id !== player?.id && "opacity-70"
              )}
            >
              <div className="relative shrink-0">
                <div className={cn(
                  "w-11 h-11 flex items-center justify-center text-2xl rounded-full border-2",
                  getAvatarBg(index)
                )}>
                  {p.avatar}
                </div>
                {p.isHost && (
                  <div className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-400 text-black rounded-full border-2 border-[#05030d] flex items-center justify-center text-[10px] font-bold shadow-lg">
                    ✎
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className={cn(
                    "text-sm font-black truncate tracking-tight",
                    p.id === player?.id ? "text-white" : "text-slate-200"
                  )}>
                    {p.username}
                  </p>
                  {p.lastGuessCorrect && (
                    <span className="text-green-500 text-xs font-black">✓</span>
                  )}
                </div>
                <p className={cn(
                  "text-[10px] font-black uppercase tracking-[0.1em] mt-0.5",
                  p.lastGuessCorrect ? "text-green-500/80" : "text-indigo-400"
                )}>
                  {p.score.toLocaleString()} PTS
                </p>
              </div>

              {p.id === player?.id && (
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 ml-1 shadow-[0_0_8px_rgba(99,102,241,0.5)]" />
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
