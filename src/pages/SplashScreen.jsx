/**
 * SplashScreen.jsx — Initial application loading experience
 */
import { useEffect } from 'react';
import { motion } from 'framer-motion';

export default function SplashScreen({ onComplete }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete();
    }, 3000); // 3 seconds splash
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-[100] bg-[#0a0a0f] flex items-center justify-center overflow-hidden">
      {/* Background Glow - centered */}
      <div className="absolute inset-0 bg-cyan-600/5 blur-[120px] rounded-full scale-150" />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ 
          duration: 1.2,
          ease: [0.16, 1, 0.3, 1]
        }}
        className="relative z-10 text-center flex flex-col items-center justify-center h-full w-full"
      >
        {/* App Icon Container */}
        <div className="relative w-40 h-40 mb-10">
          <motion.img
            src="/logo.png"
            alt="AirCanvas AI Logo"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 50, damping: 15, delay: 0.2 }}
            className="w-full h-full object-contain select-none pointer-events-none will-change-transform drop-shadow-[0_0_30px_rgba(6,182,212,0.35)]"
          />
          
          {/* Animated pulse rings */}
          <motion.div 
            animate={{ scale: [1, 1.5], opacity: [0.3, 0] }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeOut" }}
            className="absolute inset-0 rounded-[2.5rem] border-2 border-cyan-500/30"
          />
        </div>

        <motion.h1 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.8 }}
          className="text-4xl font-bold text-white tracking-tight mb-2"
        >
          AirCanvas <span className="text-cyan-400">Ai</span>
        </motion.h1>
        
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.8 }}
          className="text-white/40 text-sm tracking-[0.3em] uppercase"
        >
          Draw in Air with AI
        </motion.p>
      </motion.div>

      {/* Loading bar */}
      <div className="absolute bottom-16 w-48 h-1 bg-white/5 rounded-full overflow-hidden">
        <motion.div
          initial={{ x: '-100%' }}
          animate={{ x: '0%' }}
          transition={{ duration: 2.8, ease: "linear" }}
          className="h-full bg-gradient-to-r from-cyan-500 to-blue-500"
        />
      </div>
    </div>
  );
}
