/**
 * HelpModal.jsx — Gesture & keyboard shortcut reference overlay
 */
import { motion, AnimatePresence } from 'framer-motion';

const gestureGuide = [
  { gesture: '☝️ Index finger up', action: 'Draw on canvas' },
  { gesture: '✌️ Index + Middle up', action: 'Select / Change color' },
  { gesture: '🖐️ Open palm', action: 'Erase' },
  { gesture: '✊ Closed fist', action: 'Idle (stop)' },
  { gesture: '👍 Thumb up', action: 'Save drawing' },
  { gesture: '👌 OK sign', action: 'Clear canvas' },
];

const keyboardGuide = [
  { key: 'C', action: 'Clear canvas' },
  { key: 'S', action: 'Save as PNG' },
  { key: 'Z', action: 'Undo' },
  { key: 'Y', action: 'Redo' },
  { key: 'H', action: 'Toggle this help' },
];

export default function HelpModal({ isOpen, onClose }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="absolute inset-0 z-50 flex items-center justify-center"
          onClick={onClose}
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ duration: 0.3, type: 'spring', damping: 25 }}
            className="relative bg-[#1a1a22]/95 backdrop-blur-xl rounded-2xl border border-white/10 p-8 max-w-lg w-full mx-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Title */}
            <h2 className="text-xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent mb-1">
              AirCanvas Ai
            </h2>
            <p className="text-white/40 text-sm mb-6 uppercase tracking-wider font-medium">Quick Reference Guide</p>

            {/* Gesture Guide */}
            <div className="mb-6">
              <h3 className="text-xs font-semibold text-cyan-400 uppercase tracking-widest mb-3">
                Hand Gestures
              </h3>
              <div className="space-y-2">
                {gestureGuide.map(({ gesture, action }) => (
                  <div key={gesture} className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-white/5">
                    <span className="text-sm text-white/80">{gesture}</span>
                    <span className="text-sm text-white/50">{action}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Keyboard Guide */}
            <div className="mb-6">
              <h3 className="text-xs font-semibold text-orange-400 uppercase tracking-widest mb-3">
                Keyboard Shortcuts
              </h3>
              <div className="space-y-2">
                {keyboardGuide.map(({ key, action }) => (
                  <div key={key} className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-white/5">
                    <kbd className="text-xs font-mono bg-white/10 px-2 py-0.5 rounded text-white/90 border border-white/10">
                      {key}
                    </kbd>
                    <span className="text-sm text-white/50">{action}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Close hint */}
            <p className="text-center text-white/30 text-xs">
              Press <kbd className="font-mono bg-white/10 px-1.5 py-0.5 rounded text-white/50 border border-white/10">H</kbd> or click outside to close
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
