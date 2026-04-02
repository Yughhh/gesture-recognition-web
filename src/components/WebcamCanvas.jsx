/**
 * WebcamCanvas.jsx — Core component: webcam display + drawing canvas + tracking loop
 */
import { useRef, useEffect, useCallback, useState, useMemo } from 'react';
import { GESTURE, LM, HAND_CONNECTIONS, GESTURE_INFO } from '../utils/constants';
import { landmarkToPixel, getFingerStates } from '../utils/fingerUtils';

export default function WebcamCanvas({
  handTracking,
  gestureClassifier,
  drawingEngine,
  onGestureChange,
  onFpsUpdate,
  onColorCycle,
  facingMode = 'user',
}) {
  const videoRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const animFrameRef = useRef(null);
  const fpsFramesRef = useRef([]);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [debugStates, setDebugStates] = useState({ states: [], gesture: 'IDLE' });
  const isErasingRef = useRef(false);
  const gestureRef = useRef(GESTURE.IDLE);

  // Memoize drawingEngine to prevent unnecessary effect triggers
  const memoizedDrawingEngine = useMemo(() => drawingEngine, [drawingEngine]);

  // ── Initialize webcam ──
  useEffect(() => {
    let stream = null;

    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: facingMode,
          },
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current.play();
            setCameraReady(true);
          };
        }
      } catch (err) {
        console.error('Camera error:', err);
        setCameraError(err.message);
      }
    }

    setCameraReady(false); // Reset when changing camera
    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(t => t.stop());
      }
    };
  }, [facingMode]);

  // ── Initialize drawing canvas when camera is ready ──
  useEffect(() => {
    if (cameraReady && memoizedDrawingEngine.canvasRef.current) {
      const video = videoRef.current;
      const drawCanvas = memoizedDrawingEngine.canvasRef.current;
      const overlayCanvas = overlayCanvasRef.current;

      // Match canvas size to video
      drawCanvas.width = video.videoWidth;
      drawCanvas.height = video.videoHeight;
      overlayCanvas.width = video.videoWidth;
      overlayCanvas.height = video.videoHeight;

      memoizedDrawingEngine.initCanvas(drawCanvas);
    }
  }, [cameraReady, memoizedDrawingEngine]);

  // ── Main tracking/drawing loop ──
  const trackingLoop = useCallback(() => {
    const video = videoRef.current;
    if (!video || !cameraReady || !handTracking.isLoaded) {
      animFrameRef.current = requestAnimationFrame(trackingLoop);
      return;
    }

    // FPS tracking
    const now = performance.now();
    fpsFramesRef.current.push(now);
    while (fpsFramesRef.current.length > 0 && fpsFramesRef.current[0] < now - 1000) {
      fpsFramesRef.current.shift();
    }
    onFpsUpdate?.(fpsFramesRef.current.length);

    // Detect hand
    const result = handTracking.detect(video);
    const landmarks = result?.landmarks || null;
    const handedness = result?.handedness || 'Right';

    // Get raw finger states for debugging
    let rawStates = [];
    if (landmarks) {
      rawStates = getFingerStates(landmarks, handedness);
    }

    // Classify gesture
    const { gesture, shouldSave, shouldClear, shouldChangeColor } = gestureClassifier.classify(landmarks, handedness);
    gestureRef.current = gesture;
    onGestureChange?.(gesture);
    
    setDebugStates({ states: rawStates, gesture });

    // Handle one-shot gestures
    if (shouldSave) memoizedDrawingEngine.saveAsImage();
    if (shouldClear) memoizedDrawingEngine.clearCanvas();
    if (shouldChangeColor) onColorCycle?.();

    // Get canvas dimensions
    const w = video.videoWidth;
    const h = video.videoHeight;

    // ── Handle drawing actions ──
    if (landmarks) {
      const indexTip = landmarkToPixel(landmarks[LM.INDEX_TIP], w, h);
      const palmCenter = {
        x: (landmarks[LM.WRIST].x + landmarks[LM.MIDDLE_MCP].x) / 2 * w,
        y: (landmarks[LM.WRIST].y + landmarks[LM.MIDDLE_MCP].y) / 2 * h,
      };

      if (gesture === GESTURE.DRAW) {
        memoizedDrawingEngine.startStroke();
        memoizedDrawingEngine.addPoint(indexTip.x, indexTip.y);
        if (isErasingRef.current) {
          isErasingRef.current = false;
        }
      } else {
        if (memoizedDrawingEngine.canvasRef.current) {
          memoizedDrawingEngine.endStroke();
        }
      }

      if (gesture === GESTURE.ERASE) {
        if (!isErasingRef.current) {
          isErasingRef.current = true;
          // Push undo state at start of erase session
          const ctx = memoizedDrawingEngine.canvasRef.current?.getContext('2d');
          if (ctx) {
            const canvas = memoizedDrawingEngine.canvasRef.current;
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            // Simple: we won't duplicate undo logic here, it's handled by the engine
          }
        }
        drawingEngine.eraseAt(palmCenter.x, palmCenter.y);
      } else {
        if (isErasingRef.current) {
          isErasingRef.current = false;
        }
      }
    } else {
      drawingEngine.endStroke();
      isErasingRef.current = false;
    }

    // ── Draw overlay (hand skeleton + cursor) ──
    drawOverlay(landmarks, w, h);

    animFrameRef.current = requestAnimationFrame(trackingLoop);
  }, [cameraReady, handTracking, gestureClassifier, drawingEngine, onGestureChange, onFpsUpdate]);

  useEffect(() => {
    animFrameRef.current = requestAnimationFrame(trackingLoop);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [trackingLoop]);

  // ── Draw hand skeleton & cursor on overlay canvas ──
  function drawOverlay(landmarks, w, h) {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    if (!landmarks) return;

    // Draw hand connections
    ctx.strokeStyle = 'rgba(100, 255, 120, 0.4)';
    ctx.lineWidth = 1.5;
    for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
      const start = landmarkToPixel(landmarks[startIdx], w, h);
      const end = landmarkToPixel(landmarks[endIdx], w, h);
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    }

    // Draw fingertip dots
    const tips = [LM.THUMB_TIP, LM.INDEX_TIP, LM.MIDDLE_TIP, LM.RING_TIP, LM.PINKY_TIP];
    for (const tipIdx of tips) {
      const pt = landmarkToPixel(landmarks[tipIdx], w, h);
      ctx.fillStyle = 'rgba(100, 255, 120, 0.8)';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw cursor based on gesture
    const gesture = gestureRef.current;
    const indexTip = landmarkToPixel(landmarks[LM.INDEX_TIP], w, h);

    if (gesture === GESTURE.DRAW) {
      // Glowing cursor
      const color = drawingEngine.colorRef.current;
      const gradient = ctx.createRadialGradient(indexTip.x, indexTip.y, 2, indexTip.x, indexTip.y, 20);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, 'transparent');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(indexTip.x, indexTip.y, 20, 0, Math.PI * 2);
      ctx.fill();

      // Inner dot
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(indexTip.x, indexTip.y, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (gesture === GESTURE.ERASE) {
      // Eraser cursor (dashed circle)
      const palmCenter = {
        x: (landmarks[LM.WRIST].x + landmarks[LM.MIDDLE_MCP].x) / 2 * w,
        y: (landmarks[LM.WRIST].y + landmarks[LM.MIDDLE_MCP].y) / 2 * h,
      };
      const screenScale = Math.max(1, window.innerWidth / 1024);
      const scaledEraserSize = Math.max(20, Math.round(drawingEngine.eraserSizeRef.current * screenScale * 1.5));

      ctx.strokeStyle = 'rgba(200, 200, 220, 0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(palmCenter.x, palmCenter.y, scaledEraserSize, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Crosshair
      const cs = 8;
      ctx.beginPath();
      ctx.moveTo(palmCenter.x - cs, palmCenter.y);
      ctx.lineTo(palmCenter.x + cs, palmCenter.y);
      ctx.moveTo(palmCenter.x, palmCenter.y - cs);
      ctx.lineTo(palmCenter.x, palmCenter.y + cs);
      ctx.stroke();
    } else if (gesture === GESTURE.SELECT) {
      // Selection crosshair
      ctx.strokeStyle = 'rgba(255, 200, 80, 0.8)';
      ctx.lineWidth = 1.5;
      const s = 14;
      ctx.beginPath();
      ctx.moveTo(indexTip.x - s, indexTip.y);
      ctx.lineTo(indexTip.x + s, indexTip.y);
      ctx.moveTo(indexTip.x, indexTip.y - s);
      ctx.lineTo(indexTip.x, indexTip.y + s);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 200, 80, 0.8)';
      ctx.beginPath();
      ctx.arc(indexTip.x, indexTip.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-transparent">
      {/* Camera error state */}
      {cameraError && (
        <div className="absolute inset-0 flex items-center justify-center z-50">
          <div className="bg-red-900/80 backdrop-blur-md rounded-2xl p-8 text-center max-w-md">
            <div className="text-4xl mb-4">📷</div>
            <h2 className="text-xl font-semibold text-white mb-2">Camera Access Required</h2>
            <p className="text-red-200 text-sm">{cameraError}</p>
            <p className="text-red-300 text-xs mt-3">Please allow camera access and refresh the page.</p>
          </div>
        </div>
      )}

      {/* Loading state */}
      {!cameraReady && !cameraError && (
        <div className="absolute inset-0 flex items-center justify-center z-50">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-white/20 border-t-cyan-400 rounded-full animate-spin mx-auto mb-4" />
            <p className="text-white/60 text-sm">Starting camera...</p>
          </div>
        </div>
      )}

      {/* Video */}
      <video
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-cover opacity-90"
        style={{ transform: facingMode === 'user' ? 'scaleX(-1)' : 'none' }}
        playsInline
        muted
      />

      {/* Drawing canvas */}
      <canvas
        ref={memoizedDrawingEngine.canvasRef}
        className="absolute inset-0 w-full h-full object-cover drop-shadow-2xl"
        style={{ transform: facingMode === 'user' ? 'scaleX(-1)' : 'none', pointerEvents: 'none' }}
      />

      {/* Overlay canvas for hand skeleton & cursor */}
      <canvas
        ref={overlayCanvasRef}
        className="absolute inset-0 w-full h-full object-cover"
        style={{ transform: facingMode === 'user' ? 'scaleX(-1)' : 'none', pointerEvents: 'none' }}
      />
    </div>
  );
}
