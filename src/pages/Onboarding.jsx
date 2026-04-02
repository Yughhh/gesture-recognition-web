/**
 * Onboarding.jsx — Professional first-run experience
 */
import { motion } from 'framer-motion';
import { MousePointer2, Eraser, Palette, Save, ChevronRight, Sparkles } from 'lucide-react';
import FeatureCard from '../components/FeatureCard';
import DeviceGuide from '../components/DeviceGuide';
import { getDeviceInfo } from '../utils/detectDevice';

export default function Onboarding({ onComplete }) {
  const { isMobile } = getDeviceInfo();

  const isRevisiting = localStorage.getItem('onboarding_complete') === 'true';

  const handleFinish = () => {
    localStorage.setItem('onboarding_complete', 'true');
    onComplete();
  };

  return (
    <div className="fixed inset-0 z-[90] bg-[#0a0a0f] text-white overflow-y-auto scroll-smooth font-inter">
      {/* Hero Section */}
      <section className="min-h-screen flex flex-col items-center justify-center px-6 relative py-20">
         <motion.div
           initial={{ opacity: 0, scale: 0.8 }}
           animate={{ opacity: 1, scale: 1 }}
           className="absolute top-1/4 left-1/2 -translate-x-1/2 w-64 h-64 bg-cyan-600/10 blur-[100px] rounded-full -z-10"
         />
         
         <motion.div
           initial={{ opacity: 0, y: 30 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.8 }}
           className="text-center max-w-2xl"
         >
           <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-bold uppercase tracking-widest mb-8">
             <Sparkles size={14} /> AI Powered Creativity
           </div>
           
           <div className="relative mb-4 w-full flex justify-center">
               <motion.div
                 initial={{ scale: 0.7, opacity: 0 }}
                 animate={{ scale: 1, opacity: 1 }}
                 transition={{ 
                   type: "spring", 
                   stiffness: 40, 
                   damping: 20, 
                   delay: 0.2 
                 }}
                 className="h-[240px] md:h-[360px] w-full max-w-[700px] overflow-hidden flex items-center justify-center p-0"
               >
                 <img 
                   src="/full-logo.png" 
                   alt="AirCanvas AI Full Logo" 
                   className="w-full h-full object-contain select-none pointer-events-none scale-[1.0] will-change-transform"
                 />
               </motion.div>
            </div>
            
            <p className="text-white/40 text-lg md:text-xl leading-relaxed mb-8 font-medium">
              Experience the future of drawing. Control your screen with simple hand gestures powered by advanced real-time AI.
            </p>

           <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => document.getElementById('features').scrollIntoView()}
                className="px-8 py-4 bg-white text-black font-bold rounded-2xl flex items-center gap-3 w-full sm:w-auto justify-center"
              >
                Learn More <ChevronRight size={20} />
              </motion.button>
              <button 
                onClick={handleFinish}
                className="px-8 py-4 bg-white/5 border border-white/10 text-white font-bold rounded-2xl hover:bg-white/10 transition-all w-full sm:w-auto"
              >
                {isRevisiting ? 'Continue' : 'Skip Intro'}
              </button>
           </div>
         </motion.div>
      </section>

      {/* Feature Explanation Section */}
      <section id="features" className="py-24 px-6 bg-gradient-to-b from-transparent to-white/[0.02]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
             <h2 className="text-3xl font-bold mb-4">Core Gestures</h2>
             <p className="text-white/40">Master these simple poses to control the canvas.</p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <FeatureCard 
              icon={MousePointer2} 
              title="Draw Mode" 
              description="Point your index finger and move to draw smooth neon strokes."
              delay={0.1}
            />
            <FeatureCard 
              icon={Eraser} 
              title="Eraser Mode" 
              description="Open your full palm towards the camera to wipe specific areas."
              delay={0.2}
            />
            <FeatureCard 
              icon={Palette} 
              title="Change Color" 
              description="Show two fingers to cycle through the vibrant neon palette."
              delay={0.3}
            />
            <FeatureCard 
              icon={Save} 
              title="Save Art" 
              description="Give a thumbs up or use the toolbar to save your work as a PNG."
              delay={0.4}
            />
          </div>
        </div>
      </section>

      {/* Device-Specific Guide Section */}
      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto rounded-[3rem] bg-[#141418]/60 border border-white/[0.08] p-8 md:p-16 shadow-2xl relative overflow-hidden">
           <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/20 blur-[80px] -z-10" />
           <DeviceGuide isMobile={isMobile} />
           
           <div className="mt-16 flex justify-center">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleFinish}
                className="px-12 py-5 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-black rounded-3xl text-xl shadow-xl shadow-cyan-500/20 flex items-center gap-4"
              >
                {isRevisiting ? 'Back to Canvas' : "Let's Draw"} <ChevronRight size={24} />
              </motion.button>
           </div>
        </div>
      </section>
      
      <footer className="py-12 text-center text-white/10 text-[10px] uppercase tracking-[0.2em] font-bold">
        AirCanvas Ai © 2026 • Premium Gesture Drawing
      </footer>
    </div>
  );
}
