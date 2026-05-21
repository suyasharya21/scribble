import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Layout, Palette, Users, Play, Plus, BookOpen, Globe } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { cn } from '../lib/utils';

export default function LandingPage() {
  const [username, setUsername] = useState('');
  const [roomIdInput, setRoomIdInput] = useState('');
  const [showJoinInput, setShowJoinInput] = useState(false);
  const { createRoom, joinRoom, playOnline, error, setError } = useGameStore();

  const avatars = [
    '🎨', '🐘', '🚀', '🍕', '🎸', '🍦', '🎮', '🦄', '🐱', '🐶'
  ];
  const [selectedAvatar, setSelectedAvatar] = useState(avatars[0]);

  const handleCreateRoom = () => {
    if (!username.trim()) {
      setError('Please enter a username');
      return;
    }
    createRoom(username, selectedAvatar);
  };

  const handlePlayOnline = () => {
    if (!username.trim()) {
      setError('Please enter a username');
      return;
    }
    playOnline(username, selectedAvatar);
  };

  const handleJoinRoom = () => {
    if (!username.trim()) {
      setError('Please enter a username');
      return;
    }
    if (!roomIdInput.trim()) {
      setError('Please enter a room ID');
      return;
    }
    joinRoom(roomIdInput.toUpperCase(), username, selectedAvatar);
  };

  return (
    <div className="min-h-screen bg-[#0a0510] text-white flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Connection Toast */}
      <div className="fixed top-6 right-6 z-[100]">
        <div className={cn(
          "px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border flex items-center gap-2",
          "bg-black/40 backdrop-blur-md",
          "border-white/5 text-slate-500"
        )}>
          <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" />
          Server Connected
        </div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="z-10 w-full max-w-md space-y-8"
      >
        <div className="text-center space-y-3">
          <motion.div
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ repeat: Infinity, duration: 4 }}
            className="inline-flex w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl items-center justify-center font-black text-3xl shadow-xl shadow-indigo-600/25 rotate-3"
          >
            S
          </motion.div>
          <div>
            <h1 className="text-5xl font-black tracking-tight text-white">
              Scribble<span className="text-indigo-400">Art</span>
            </h1>
            <p className="text-gray-400 font-mono tracking-[0.3em] uppercase text-[10px] mt-1">Multiplayer Real-time Drawing</p>
          </div>
        </div>

        <div className="glass rounded-[2rem] p-10 shadow-2xl space-y-8">
          <div className="space-y-5">
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2.5 block ml-1">Your Alias</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter nickname..."
                className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all placeholder:text-slate-700 font-bold"
              />
            </div>

            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-3 block ml-1">Identity</label>
              <div className="flex flex-wrap gap-2.5 justify-center">
                {avatars.map((avatar) => (
                  <button
                    key={avatar}
                    onClick={() => setSelectedAvatar(avatar)}
                    className={cn(
                      "w-12 h-12 flex items-center justify-center text-2xl rounded-xl border-2 transition-all hover:scale-110",
                      selectedAvatar === avatar 
                        ? "bg-indigo-500/10 border-indigo-500 shadow-lg shadow-indigo-500/20" 
                        : "bg-black/20 border-white/5 opacity-50 hover:opacity-100"
                    )}
                  >
                    {avatar}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <motion.p 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              className="text-red-400 text-xs text-center font-bold uppercase tracking-wider"
            >
              • {error} •
            </motion.p>
          )}

          <div className="space-y-3 pt-2">
            {!showJoinInput ? (
              <>
                <button
                  onClick={handlePlayOnline}
                  className="w-full bg-white text-indigo-600 hover:bg-slate-100 font-black py-5 rounded-2xl shadow-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 uppercase tracking-widest text-sm"
                >
                  <Globe size={20} />
                  Play Online
                </button>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={handleCreateRoom}
                    className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black py-5 rounded-2xl shadow-xl shadow-indigo-600/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2 uppercase tracking-widest text-xs"
                  >
                    <Plus size={18} />
                    Private
                  </button>
                  <button
                    onClick={() => setShowJoinInput(true)}
                    className="w-full bg-white/5 hover:bg-white/10 text-white font-black py-5 rounded-2xl border border-white/10 transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-xs"
                  >
                    <Users size={18} />
                    Join Code
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <input
                  type="text"
                  value={roomIdInput}
                  onChange={(e) => setRoomIdInput(e.target.value.toUpperCase())}
                  placeholder="ROOM CODE"
                  className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-5 text-center text-2xl font-black tracking-[0.4em] outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all placeholder:text-[10px] placeholder:font-black placeholder:tracking-[0.2em]"
                />
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setShowJoinInput(false)}
                    className="bg-white/5 hover:bg-white/10 text-slate-400 font-black py-5 rounded-2xl transition-all uppercase tracking-widest text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleJoinRoom}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-black py-5 rounded-2xl transition-all shadow-xl shadow-indigo-600/20 uppercase tracking-widest text-xs"
                  >
                    Connect
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="text-center">
          <p className="text-slate-600 text-[10px] font-black uppercase tracking-[0.3em] mb-2">
            Studio Production • MMXXVI
          </p>
          <p className="text-slate-800 text-[8px] font-bold uppercase tracking-[0.2em]">
            Server instance: {window.location.hostname.includes('ais-dev') ? 'DEVELOPMENT' : 'PUBLIC'}
          </p>
        </div>
      </motion.div>
    </div>
  );
}
