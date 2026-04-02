/**
 * ColorPalette.jsx — Color swatch picker with selection ring
 */
import { motion } from 'framer-motion';
import { COLOR_PALETTE } from '../utils/constants';

export default function ColorPalette({ selectedIndex, onSelect }) {
  return (
    <div className="flex items-center gap-1.5">
      {COLOR_PALETTE.map((color, i) => (
        <motion.button
          key={i}
          onClick={() => onSelect(i)}
          whileHover={{ scale: 1.2 }}
          whileTap={{ scale: 0.9 }}
          className="relative rounded-full transition-all duration-150 cursor-pointer"
          style={{
            width: i === selectedIndex ? 28 : 22,
            height: i === selectedIndex ? 28 : 22,
            backgroundColor: color,
            boxShadow: i === selectedIndex
              ? `0 0 0 2.5px #141418, 0 0 0 4.5px ${color}, 0 0 12px ${color}60`
              : '0 0 0 1px rgba(255,255,255,0.1)',
          }}
          title={`Color ${i + 1}`}
        />
      ))}
    </div>
  );
}
