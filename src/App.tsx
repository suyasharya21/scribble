import React, { useEffect } from 'react';
import LandingPage from './components/LandingPage';
import GameUI from './components/GameUI';
import { useGameStore } from './store/gameStore';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const { room, connect, isConnected } = useGameStore();

  useEffect(() => {
    connect();
  }, [connect]);

  if (!isConnected) {
    return (
      <div className="h-screen bg-[#0a0510] flex items-center justify-center">
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0510] text-white">
      <AnimatePresence mode="wait">
        {!room ? (
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <LandingPage />
          </motion.div>
        ) : (
          <motion.div
            key="game"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full"
          >
            <GameUI />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

