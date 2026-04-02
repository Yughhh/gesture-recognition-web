/**
 * DeviceGuide.jsx - Tailored instructions based on device type
 */
import { Smartphone, Monitor, ShieldCheck, Zap, Hand, Sun, MousePointerClick, RefreshCcw } from 'lucide-react';
import { motion } from 'framer-motion';

export default function DeviceGuide({ isMobile }) {
  if (isMobile) {
    return (
      <div className="space-y-6">
        <h2 className="text-white font-bold text-2xl flex items-center gap-3">
          <Smartphone className="text-cyan-400" />
          How to Use on Mobile
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <GuideItem icon={<RefreshCcw />} text="Use the toggle button to switch between front and back cameras." />
          <GuideItem icon={<Sun />} text="Ensure your environment has bright, even lighting." />
          <GuideItem icon={<ShieldCheck />} text="Hold your phone steady or prop it up against a surface." />
          <GuideItem icon={<Zap />} text="Avoid rapid hand movements for the most precise tracking." />
        </div>
        
        <div className="mt-8 bg-cyan-500/10 border border-cyan-500/20 p-4 rounded-2xl flex items-start gap-4">
          <div className="bg-cyan-500 rounded-full p-2 mt-1">
             <Smartphone size={16} className="text-white" />
          </div>
          <div>
            <p className="text-cyan-400 font-bold text-sm mb-1 uppercase tracking-wider">Pro Tip</p>
            <p className="text-white/80 text-sm">Use **Landscape Mode** for a wider drawing field and a better creative experience.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-white font-bold text-2xl flex items-center gap-3">
        <Monitor className="text-cyan-400" />
        How to Use on Desktop
      </h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <GuideItem icon={<Hand />} text="Maintain a distance of about 2-3 feet from your webcam." />
        <GuideItem icon={<ShieldCheck />} text="Ensure your full hand is visible within the camera frame." />
        <GuideItem icon={<MousePointerClick />} text="Use gestures like 'Draw' or 'Clear' with confident poses." />
      </div>

      <div className="mt-6">
        <p className="text-white/40 text-xs uppercase tracking-widest mb-3 font-bold">Keyboard Shortcuts</p>
        <div className="flex flex-wrap gap-2">
          {['C: Clear', 'S: Save', 'Z: Undo', 'Y: Redo', 'F: Flip Camera'].map(key => (
            <kbd key={key} className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/50 text-xs font-mono">
              {key}
            </kbd>
          ))}
        </div>
      </div>
    </div>
  );
}

function GuideItem({ icon, text }) {
  return (
    <motion.div 
      initial={{ opacity: 0, x: -10 }}
      whileInView={{ opacity: 1, x: 0 }}
      className="flex items-center gap-4 p-4 rounded-2xl bg-white/[0.03] border border-white/5"
    >
      <div className="text-cyan-400/80 shrink-0">
        {icon}
      </div>
      <p className="text-white/60 text-sm leading-tight">{text}</p>
    </motion.div>
  );
}
