/**
 * useHandTracking.js — MediaPipe HandLandmarker hook
 * Initializes the model and runs per-frame detection in VIDEO mode.
 */
import { useRef, useCallback, useState, useEffect } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

export default function useHandTracking() {
  const landmarkerRef = useRef(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState(null);
  const lastTimestampRef = useRef(0);

  // Initialize MediaPipe HandLandmarker
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
        );

        const handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/hand_landmarker.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 1,
          minHandDetectionConfidence: 0.7,
          minHandPresenceConfidence: 0.6,
          minTrackingConfidence: 0.6,
        });

        if (!cancelled) {
          landmarkerRef.current = handLandmarker;
          setIsLoaded(true);
        }
      } catch (err) {
        console.error('Failed to initialize HandLandmarker:', err);
        if (!cancelled) {
          setError(err.message);
        }
      }
    }

    init();
    return () => { cancelled = true; };
  }, []);

  /**
   * Detect hand landmarks from a video element.
   * Must be called with a monotonically increasing timestamp.
   * @param {HTMLVideoElement} videoEl
   * @returns {{ landmarks, handedness } | null}
   */
  const detect = useCallback((videoEl) => {
    if (!landmarkerRef.current || !videoEl || videoEl.readyState < 2) {
      return null;
    }

    // Ensure monotonically increasing timestamp
    const timestamp = performance.now();
    if (timestamp <= lastTimestampRef.current) {
      return null;
    }
    lastTimestampRef.current = timestamp;

    try {
      const results = landmarkerRef.current.detectForVideo(videoEl, timestamp);

      if (results.landmarks && results.landmarks.length > 0) {
        return {
          landmarks: results.landmarks[0],
          handedness: results.handedness?.[0]?.[0]?.categoryName || 'Right',
        };
      }
    } catch (e) {
      // Silently ignore detection errors (can happen when video is resizing)
    }

    return null;
  }, []);

  return { detect, isLoaded, error };
}
