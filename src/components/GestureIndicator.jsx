/**
 * GestureIndicator.jsx — Animated gesture badge + FPS counter
 */
import { motion, AnimatePresence } from 'framer-motion';
import { GESTURE_INFO, GESTURE } from '../utils/constants';

export default function GestureIndicator({ gesture, fps }) {
  const info = GESTURE_INFO[gesture] || GESTURE_INFO[GESTURE.IDLE];
  const fpsColor = fps >= 25 ? 'text-emerald-400' : fps >= 15 ? 'text-amber-400' : 'text-red-400';

  return (
    <div className="flex items-center gap-3">
      {/* Gesture badge */}
      <AnimatePresence mode="wait">
        <motion.div
          key={gesture}
          initial={{ opacity: 0, scale: 0.8, y: -5 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 5 }}
          transition={{ duration: 0.2 }}
          className="flex items-center gap-2 px-3 py-1.5 rounded-full border"
          style={{
            backgroundColor: `${info.color}15`,
            borderColor: `${info.color}40`,
          }}
        >
          <span
            className="w-2 h-2 rounded-full animate-pulse"
            style={{ backgroundColor: info.color }}
          />
          <span
            className="text-xs font-semibold tracking-wider uppercase"
            style={{ color: info.color }}
          >
            {info.label}
          </span>
        </motion.div>
      </AnimatePresence>

      {/* FPS counter */}
      <div className={`text-xs font-mono ${fpsColor} opacity-80`}>
        {fps} FPS
      </div>
    </div>
  );
}
