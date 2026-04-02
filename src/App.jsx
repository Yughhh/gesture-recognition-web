/**
 * App.jsx — View Controller for AirCanvas Ai
 */
import { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import SplashScreen from './pages/SplashScreen';
import Onboarding from './pages/Onboarding';
import Home from './pages/Home';

// Hooks and constants for top-level loading
import useHandTracking from './hooks/useHandTracking';
import useGestureClassifier from './hooks/useGestureClassifier';
import useDrawingEngine from './hooks/useDrawingEngine';
import useDeviceDetect from './hooks/useDeviceDetect';
import { GESTURE, COLOR_PALETTE } from './utils/constants';

const VIEWS = {
  SPLASH: 'SPLASH',
  ONBOARDING: 'ONBOARDING',
  APP: 'APP',
};

export default function App() {
  const [view, setView] = useState(VIEWS.SPLASH);
  
  // Initialize AI hooks at the top-level
  const handTracking = useHandTracking();
  const gestureClassifier = useGestureClassifier();
  const drawingEngine = useDrawingEngine();
  const { isMobile } = useDeviceDetect();

  useEffect(() => {
     // Check if onboarding is already completed
     const isComplete = localStorage.getItem('onboarding_complete') === 'true';

     // Wait for splash animation then route appropriately
     const timer = setTimeout(() => {
       if (isComplete) {
         setView(VIEWS.APP);
       } else {
         setView(VIEWS.ONBOARDING);
       }
     }, 3200); // 3.2s to match splash animation

     return () => clearTimeout(timer);
  }, []);

  return (
    <div className="bg-[#0a0a0f] text-white w-full h-full overflow-hidden fixed inset-0">
      <AnimatePresence mode="wait">
        {view === VIEWS.SPLASH && (
          <motion.div
            key="splash"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full h-full"
          >
            <SplashScreen onComplete={() => {}} />
          </motion.div>
        )}

        {view === VIEWS.ONBOARDING && (
          <motion.div
            key="onboarding"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="w-full h-full"
          >
            <Onboarding onComplete={() => setView(VIEWS.APP)} />
          </motion.div>
        )}

        {view === VIEWS.APP && (
          <motion.div
            key="app"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="w-full h-full"
          >
            <Home 
              handTracking={handTracking}
              gestureClassifier={gestureClassifier}
              drawingEngine={drawingEngine}
              onGoToOnboarding={() => setView(VIEWS.ONBOARDING)}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
