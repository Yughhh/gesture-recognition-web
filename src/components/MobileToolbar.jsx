import { useState } from 'react';
import { Camera, Undo2, Redo2, Palette, Trash2, Download, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { COLOR_PALETTE } from '../utils/constants';

export default function MobileToolbar({
  colorIndex,
  onColorChange,
  onClear,
  onSave,
  onUndo,
  onRedo,
  onToggleCamera,
  onToggleHelp,
}) {
  const [showColorPalette, setShowColorPalette] = useState(false);

  return (
    <>
      {/* Color Palette Overlay */}
      <AnimatePresence>
        {showColorPalette && (
          <motion.div 
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
            className="absolute bottom-28 left-1/2 -translate-x-1/2 w-max max-w-[90vw] bg-[#1a1a24]/90 backdrop-blur-xl border border-white/10 rounded-3xl p-4 flex gap-3 justify-center z-40 shadow-2xl flex-wrap"
          >
            {COLOR_PALETTE.map((color, i) => (
              <motion.button
                key={color}
                whileHover={{ scale: 1.15 }}
                whileTap={{ scale: 0.85 }}
                onClick={() => {
                  onColorChange(i);
                  setShowColorPalette(false);
                }}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${
                  i === colorIndex ? 'scale-110 shadow-[0_0_20px_rgba(255,255,255,0.6)] border-2 border-white' : 'scale-90 opacity-70 border border-transparent hover:opacity-100 hover:border-white/50'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Floating Capsule (Thumb Zone) */}
      <motion.div 
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 25, delay: 0.1 }}
        className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-[#1a1a24]/80 backdrop-blur-2xl border border-white/10 rounded-[2rem] p-2 flex gap-2 sm:gap-4 items-center z-40 shadow-2xl"
      >
        <button onClick={onClear} className="w-12 h-12 flex items-center justify-center rounded-full text-red-400 hover:bg-red-500/20 transition-colors active:scale-90">
          <Trash2 size={22} />
        </button>
        
        <button onClick={onUndo} className="w-12 h-12 flex items-center justify-center rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-colors active:scale-90">
          <Undo2 size={22} />
        </button>

        {/* Central Prominent Color Picker Toggle */}
        <button
          onClick={() => setShowColorPalette(!showColorPalette)}
          className="relative group p-1 mx-1 active:scale-90 transition-transform"
        >
          <div 
            className="w-14 h-14 rounded-full shadow-[0_0_20px_rgba(0,0,0,0.6)] border-2 border-white/30"
            style={{ backgroundColor: COLOR_PALETTE[colorIndex] }}
          />
          <Palette size={20} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white/90 drop-shadow-lg" />
        </button>

        <button onClick={onToggleCamera} className="w-12 h-12 flex items-center justify-center rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-colors active:scale-90">
          <Camera size={22} />
        </button>
        
        <button onClick={onSave} className="w-12 h-12 flex items-center justify-center rounded-full text-cyan-400 hover:bg-cyan-500/20 transition-colors active:scale-90">
          <Download size={22} />
        </button>
      </motion.div>

      {/* Top Floating Buttons (Help only) */}
      <div className="absolute top-4 right-4 flex gap-3 z-40">
        <button onClick={onRedo} className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center text-white/60 active:scale-90 hover:text-white">
          <Redo2 size={18} />
        </button>
        <button onClick={onToggleHelp} className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center text-white/60 active:scale-90 hover:text-white">
          <Info size={18} />
        </button>
      </div>
    </>
  );
}
