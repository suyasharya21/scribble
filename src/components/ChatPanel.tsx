import React, { useState, useRef, useEffect } from 'react';
import { Send, MessageSquare } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function ChatPanel() {
  const [text, setText] = useState('');
  const { messages, sendMessage, player, room } = useGameStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    sendMessage(text);
    setText('');
  };

  const isDrawing = room?.gameState.status === 'DRAWING';
  const isHost = player?.isHost;

  return (
    <div className="flex flex-col h-full glass rounded-[2rem] overflow-hidden shadow-2xl">
      <div className="p-5 border-b border-white/5 bg-white/5 flex items-center justify-between">
         <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400">Live Guesses</h3>
         <div className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.5)] animate-pulse" />
      </div>

      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar"
      >
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "text-sm leading-relaxed font-medium transition-all",
                msg.isSystem 
                  ? msg.isCorrectGuess 
                    ? "p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 font-bold italic" 
                    : "text-slate-500 italic text-[11px]"
                  : "text-slate-400"
              )}
            >
              {!msg.isSystem ? (
                <div className="flex flex-col gap-0.5">
                  <span className={cn(
                    "font-black text-[10px] uppercase tracking-wider",
                    msg.senderId === player?.id ? "text-indigo-400" : "text-pink-400"
                  )}>
                    {msg.senderName}:
                  </span>
                  <p className="text-slate-200">{msg.text}</p>
                </div>
              ) : (
                <p className="text-center">{msg.text}</p>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="p-5 bg-black/40 border-t border-white/5">
        <form onSubmit={handleSubmit} className="relative group">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              !isDrawing ? "Waiting..." :
              isHost ? "Type a message..." :
              player?.lastGuessCorrect ? "Guessed! ✓" :
              "Type guess..."
            }
            disabled={!isDrawing || player?.lastGuessCorrect}
            className="w-full bg-black/40 border border-white/10 rounded-xl px-5 py-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all placeholder:text-slate-700 font-bold disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!text.trim() || !isDrawing || player?.lastGuessCorrect}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 disabled:opacity-0 transition-all hover:scale-105 active:scale-95 shadow-lg shadow-indigo-600/30"
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
