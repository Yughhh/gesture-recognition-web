/**
 * Home.jsx — Main AirCanvas Ai drawing experience
 */
import { useState, useCallback, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import WebcamCanvas from '../components/WebcamCanvas';
import DesktopToolbar from '../components/DesktopToolbar';
import MobileToolbar from '../components/MobileToolbar';
import HelpModal from '../components/HelpModal';
import useDeviceDetect from '../hooks/useDeviceDetect';
import { GESTURE, COLOR_PALETTE } from '../utils/constants';

export default function Home({ handTracking, gestureClassifier, drawingEngine, onGoToOnboarding }) {
  const { isMobile } = useDeviceDetect();

  const [gesture, setGesture] = useState(GESTURE.IDLE);
  const [fps, setFps] = useState(0);
  const [colorIndex, setColorIndex] = useState(0);
  const [brushSize, setBrushSize] = useState(4);
  const [showHelp, setShowHelp] = useState(false);
  const [notification, setNotification] = useState(null);
  const [facingMode, setFacingMode] = useState('user');

  // ── Notification system ──
  const showNotification = useCallback((message) => {
    setNotification(message);
    setTimeout(() => setNotification(null), 2000);
  }, []);

  // ── Toolbar callbacks ──
  const handleColorCycle = useCallback(() => {
    setColorIndex((prev) => {
      const next = (prev + 1) % COLOR_PALETTE.length;
      drawingEngine.setColor(next);
      return next;
    });
    showNotification('Color changed');
  }, [drawingEngine, showNotification]);

  const handleColorChange = useCallback((index) => {
    setColorIndex(index);
    drawingEngine.setColor(index);
  }, [drawingEngine]);

  const handleBrushSizeChange = useCallback((size) => {
    setBrushSize(size);
    drawingEngine.setBrushSize(size);
  }, [drawingEngine]);

  const handleClear = useCallback(() => {
    drawingEngine.clearCanvas();
    showNotification('Canvas cleared');
  }, [drawingEngine, showNotification]);

  const handleSave = useCallback(() => {
    drawingEngine.saveAsImage();
    showNotification('Drawing saved as PNG');
  }, [drawingEngine, showNotification]);

  const handleUndo = useCallback(() => {
    if (drawingEngine.undo()) showNotification('Undo');
  }, [drawingEngine, showNotification]);

  const handleRedo = useCallback(() => {
    if (drawingEngine.redo()) showNotification('Redo');
  }, [drawingEngine, showNotification]);

  const handleToggleCamera = useCallback(() => {
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
    showNotification('Camera Switched');
  }, [showNotification]);

  // ── Keyboard shortcuts ──
  useEffect(() => {
    function handleKey(e) {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      const key = e.key.toLowerCase();
      switch (key) {
        case 'c': handleClear(); break;
        case 's': e.preventDefault(); handleSave(); break;
        case 'z': handleUndo(); break;
        case 'y': handleRedo(); break;
        case 'f': handleToggleCamera(); break;
        case 'h': setShowHelp(prev => !prev); break;
      }
    }

    if (!isMobile) {
      window.addEventListener('keydown', handleKey);
      return () => window.removeEventListener('keydown', handleKey);
    }
  }, [handleClear, handleSave, handleUndo, handleRedo, handleToggleCamera, isMobile]);

  return (
    <div className="fixed inset-0 overflow-hidden select-none bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#111118] via-[#0a0a0f] to-[#050508]">
      {/* Webcam + Drawing Canvas */}
      <WebcamCanvas
        handTracking={handTracking}
        gestureClassifier={gestureClassifier}
        drawingEngine={drawingEngine}
        onGestureChange={setGesture}
        onFpsUpdate={setFps}
        onColorCycle={handleColorCycle}
        facingMode={facingMode}
      />

      {/* Toolbar Layout Switch */}
      {isMobile ? (
        <MobileToolbar
          colorIndex={colorIndex}
          onColorChange={handleColorChange}
          onClear={handleClear}
          onSave={handleSave}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onToggleCamera={handleToggleCamera}
          onToggleHelp={() => setShowHelp(prev => !prev)}
        />
      ) : (
        <DesktopToolbar
          colorIndex={colorIndex}
          brushSize={brushSize}
          gesture={gesture}
          fps={fps}
          isModelLoaded={handTracking.isLoaded}
          onColorChange={handleColorChange}
          onBrushSizeChange={handleBrushSizeChange}
          onClear={handleClear}
          onSave={handleSave}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onToggleCamera={handleToggleCamera}
          onToggleHelp={() => setShowHelp(prev => !prev)}
          onGoToOnboarding={onGoToOnboarding}
        />
      )}

      {/* Help modal */}
      <HelpModal isOpen={showHelp} onClose={() => setShowHelp(false)} />

      {/* Notification toast */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.3 }}
            className="absolute bottom-32 md:bottom-20 left-1/2 -translate-x-1/2 z-50"
          >
            <div className="bg-[#1a1a22]/90 backdrop-blur-xl text-white/80 text-sm px-5 py-2.5 rounded-full border border-white/10 shadow-xl whitespace-nowrap">
              {notification}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
