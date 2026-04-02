import { motion, AnimatePresence } from 'framer-motion';
import { Undo2, Redo2, Trash2, Download, HelpCircle, Camera } from 'lucide-react';
import ColorPalette from './ColorPalette';
import GestureIndicator from './GestureIndicator';
import { BRUSH } from '../utils/constants';

export default function DesktopToolbar({
  colorIndex,
  brushSize,
  gesture,
  fps,
  isModelLoaded,
  onColorChange,
  onBrushSizeChange,
  onClear,
  onSave,
  onUndo,
  onRedo,
  onToggleCamera,
  onToggleHelp,
  onGoToOnboarding,
}) {
  return (
    <>
      {/* ── TOP BAR ── */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="absolute top-4 left-4 right-4 z-40 flex items-center justify-between"
      >
        {/* Left: Logo + Colors */}
        <div className="flex items-center gap-4 bg-[#141418]/70 backdrop-blur-xl rounded-2xl border border-white/[0.08] px-5 py-3 shadow-2xl">
          {/* Logo */}
          <div 
            onClick={onGoToOnboarding}
            className="flex items-center gap-2 pr-4 border-r border-white/10 cursor-pointer group active:scale-95 transition-transform"
          >
            <div 
              className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center p-0 shadow-lg shadow-cyan-500/10 group-hover:shadow-cyan-400/20 transition-all"
            >
              <motion.img
                src="/logo.png"
                alt="Icon"
                className="w-full h-full object-contain select-none pointer-events-none will-change-transform"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
              />
            </div>
            <span className="text-white font-semibold text-sm tracking-tight hidden lg:block">
              AirCanvas
            </span>
          </div>

          {/* Color palette */}
          <ColorPalette selectedIndex={colorIndex} onSelect={onColorChange} />

          {/* Brush size slider */}
          <div className="flex items-center gap-2 pl-3 border-l border-white/10">
            <div
              className="rounded-full bg-current transition-all duration-150"
              style={{
                width: Math.max(4, brushSize),
                height: Math.max(4, brushSize),
                color: '#fff',
                maxWidth: 16,
                maxHeight: 16,
              }}
            />
            <input
              type="range"
              min={BRUSH.SIZE_MIN}
              max={BRUSH.SIZE_MAX}
              value={brushSize}
              onChange={(e) => onBrushSizeChange(Number(e.target.value))}
              className="w-20 h-1 accent-cyan-400 cursor-pointer"
            />
            <span className="text-white/40 text-xs font-mono w-6 text-right">{brushSize}</span>
          </div>
        </div>

        {/* Right: Gesture + FPS + Model status */}
        <div className="flex items-center gap-3 bg-[#141418]/70 backdrop-blur-xl rounded-2xl border border-white/[0.08] px-5 py-3 shadow-2xl">
          <GestureIndicator gesture={gesture} fps={fps} />

          {/* Model loading indicator */}
          <AnimatePresence>
            {!isModelLoaded && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 pl-3 border-l border-white/10"
              >
                <div className="w-3 h-3 border-2 border-white/20 border-t-yellow-400 rounded-full animate-spin" />
                <span className="text-yellow-400/80 text-xs">Loading AI...</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* ── BOTTOM ACTION BAR ── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40"
      >
        <div className="flex items-center gap-1.5 bg-[#141418]/70 backdrop-blur-xl rounded-2xl border border-white/[0.08] px-3 py-2 shadow-2xl">
          <ToolbarButton icon={<Undo2 size={16} />} label="Undo" onClick={onUndo} shortcut="Z" />
          <ToolbarButton icon={<Redo2 size={16} />} label="Redo" onClick={onRedo} shortcut="Y" />

          <div className="w-px h-6 bg-white/10 mx-1" />

          <ToolbarButton icon={<Camera size={16} />} label="Camera" onClick={onToggleCamera} shortcut="F" />

          <div className="w-px h-6 bg-white/10 mx-1" />

          <ToolbarButton icon={<Trash2 size={16} />} label="Clear" onClick={onClear} shortcut="C" danger />
          <ToolbarButton icon={<Download size={16} />} label="Save" onClick={onSave} shortcut="S" accent />

          <div className="w-px h-6 bg-white/10 mx-1" />

          <ToolbarButton icon={<HelpCircle size={16} />} label="Help" onClick={onToggleHelp} shortcut="H" />
        </div>
      </motion.div>
    </>
  );
}

function ToolbarButton({ icon, label, onClick, shortcut, danger, accent }) {
  const bgColor = danger
    ? 'hover:bg-red-500/20 active:bg-red-500/30'
    : accent
      ? 'hover:bg-cyan-500/20 active:bg-cyan-500/30'
      : 'hover:bg-white/10 active:bg-white/15';

  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-colors cursor-pointer ${bgColor}`}
      title={`${label} (${shortcut})`}
    >
      <span className="text-white/80">{icon}</span>
      <span className="text-xs text-white/60 hidden md:block">{label}</span>
    </motion.button>
  );
}
