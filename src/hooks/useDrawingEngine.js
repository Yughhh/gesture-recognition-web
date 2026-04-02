/**
 * useDrawingEngine.js — Canvas drawing engine with undo/redo
 * Uses refs exclusively to avoid React re-renders during drawing.
 */
import { useRef, useCallback, useMemo } from 'react';
import { CoordinateSmoother, VelocityEstimator, lerp, distance } from '../utils/smoothing';
import { BRUSH, ERASER, COLOR_PALETTE } from '../utils/constants';

export default function useDrawingEngine() {
  const canvasRef = useRef(null);
  const ctxRef = useRef(null);

  // Drawing state (all refs for performance)
  const isDrawingRef = useRef(false);
  const prevPointRef = useRef(null);
  const smootherRef = useRef(new CoordinateSmoother(5));
  const velocityRef = useRef(new VelocityEstimator(5));

  // Settings
  const colorRef = useRef(COLOR_PALETTE[0]);
  const colorIndexRef = useRef(0);
  const brushSizeRef = useRef(BRUSH.SIZE_DEFAULT);
  const eraserSizeRef = useRef(ERASER.SIZE_DEFAULT);

  // Undo/Redo stacks (store ImageData snapshots)
  const undoStackRef = useRef([]);
  const redoStackRef = useRef([]);
  const MAX_UNDO = 30;

  /**
   * Initialize the canvas context.
   */
  const initCanvas = useCallback((canvas) => {
    if (!canvas) return;
    canvasRef.current = canvas;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctxRef.current = ctx;

    // Save initial blank state
    pushUndo();
  }, []);

  // ── UNDO / REDO ──

  function pushUndo() {
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    if (!canvas || !ctx) return;

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    undoStackRef.current.push(imageData);
    if (undoStackRef.current.length > MAX_UNDO) {
      undoStackRef.current.shift();
    }
  }

  const undo = useCallback(() => {
    const ctx = ctxRef.current;
    const canvas = canvasRef.current;
    if (!ctx || !canvas) return false;

    if (undoStackRef.current.length > 1) {
      const current = ctx.getImageData(0, 0, canvas.width, canvas.height);
      redoStackRef.current.push(current);

      undoStackRef.current.pop();
      const prev = undoStackRef.current[undoStackRef.current.length - 1];
      ctx.putImageData(prev, 0, 0);
      return true;
    }
    return false;
  }, []);

  const redo = useCallback(() => {
    const ctx = ctxRef.current;
    const canvas = canvasRef.current;
    if (!ctx || !canvas) return false;

    if (redoStackRef.current.length > 0) {
      pushUndo();
      const next = redoStackRef.current.pop();
      ctx.putImageData(next, 0, 0);
      return true;
    }
    return false;
  }, []);

  // ── DRAWING ──

  const startStroke = useCallback(() => {
    if (!isDrawingRef.current) {
      isDrawingRef.current = true;
      prevPointRef.current = null;
      smootherRef.current.reset();
      velocityRef.current.reset();
      pushUndo();
    }
  }, []);

  const addPoint = useCallback((x, y) => {
    const ctx = ctxRef.current;
    if (!ctx || !isDrawingRef.current) return;

    const smoothed = smootherRef.current.smooth(x, y);
    const vel = velocityRef.current.update(smoothed);
    const current = smoothed;

    // Dynamic thickness: faster = thinner
    const speedFactor = Math.max(0.3, Math.min(1.0, 1.0 - vel * 0.02));
    
    // Scale slightly for larger screens to maintain perceptual thickness, but don't shrink on mobile
    const screenScale = Math.max(1, window.innerWidth / 1024);
    const thickness = Math.max(3, Math.round((brushSizeRef.current * screenScale) * speedFactor * 1.5));

    if (prevPointRef.current) {
      const prev = prevPointRef.current;
      const dist = distance(prev, current);
      const steps = Math.max(1, Math.floor(dist / 2));
      const points = lerp(prev, current, steps);

      ctx.fillStyle = colorRef.current;
      ctx.shadowBlur = Math.max(10, thickness * 2);
      ctx.shadowColor = colorRef.current;
      
      for (const pt of points) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, thickness / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      
      // Reset shadows to avoid polluting other rendering ops
      ctx.shadowBlur = 0;
    }

    prevPointRef.current = current;
  }, []);

  const endStroke = useCallback(() => {
    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      prevPointRef.current = null;
      smootherRef.current.reset();
      velocityRef.current.reset();
      redoStackRef.current = [];
    }
  }, []);

  // ── ERASING ──

  const eraseAt = useCallback((x, y) => {
    const ctx = ctxRef.current;
    if (!ctx) return;

    const screenScale = Math.max(1, window.innerWidth / 1024);
    const scaledEraserSize = Math.max(20, Math.round(eraserSizeRef.current * screenScale * 1.5));

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, scaledEraserSize, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }, []);

  // ── CANVAS OPERATIONS ──

  const clearCanvas = useCallback(() => {
    const ctx = ctxRef.current;
    const canvas = canvasRef.current;
    if (!ctx || !canvas) return;

    pushUndo();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    redoStackRef.current = [];
  }, []);

  const saveAsImage = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Create export canvas with dark background
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const exportCtx = exportCanvas.getContext('2d');

    exportCtx.fillStyle = '#141418';
    exportCtx.fillRect(0, 0, canvas.width, canvas.height);
    exportCtx.drawImage(canvas, 0, 0);

    const link = document.createElement('a');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    link.download = `aircanvas_${timestamp}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  }, []);

  // ── SETTERS ──

  const setColor = useCallback((index) => {
    colorIndexRef.current = index;
    colorRef.current = COLOR_PALETTE[index];
  }, []);

  const setBrushSize = useCallback((size) => {
    brushSizeRef.current = Math.max(BRUSH.SIZE_MIN, Math.min(BRUSH.SIZE_MAX, size));
  }, []);

  const setEraserSize = useCallback((size) => {
    eraserSizeRef.current = Math.max(ERASER.SIZE_MIN, Math.min(ERASER.SIZE_MAX, size));
  }, []);

  return useMemo(() => ({
    initCanvas,
    startStroke, addPoint, endStroke,
    eraseAt,
    clearCanvas, saveAsImage,
    undo, redo,
    setColor, setBrushSize, setEraserSize,
    colorRef, colorIndexRef, brushSizeRef, eraserSizeRef,
    canvasRef,
  }), [
    initCanvas, startStroke, addPoint, endStroke, eraseAt, 
    clearCanvas, saveAsImage, undo, redo, 
    setColor, setBrushSize, setEraserSize
  ]);
}
