/**
 * useGestureClassifier.js — Gesture state machine with time-buffered stability
 */
import { useRef, useCallback } from 'react';
import { GESTURE, GESTURE_BUFFER_FRAMES } from '../utils/constants';
import { getFingerStates, classifyGesture } from '../utils/fingerUtils';

export default function useGestureClassifier() {
  const bufferRef = useRef({ candidate: GESTURE.IDLE, firstSeen: 0 });
  const currentGestureRef = useRef(GESTURE.IDLE);
  const prevGestureRef = useRef(GESTURE.IDLE);
  const cooldownRef = useRef(0);

  /**
   * Classify gesture from landmarks with time-buffered stability.
   * @param {Array|null} landmarks - 21 normalized landmarks
   * @param {string} handedness - "Left" or "Right"
   * @returns {{ gesture: string, changed: boolean, shouldSave: boolean, shouldClear: boolean }}
   */
  const classify = useCallback((landmarks, handedness = 'Right') => {
    // Tick cooldown
    if (cooldownRef.current > 0) cooldownRef.current--;

    let rawGesture = GESTURE.IDLE;

    if (landmarks && landmarks.length >= 21) {
      const fingerStates = getFingerStates(landmarks, handedness);
      rawGesture = classifyGesture(fingerStates, landmarks);
    }

    // Time-based stabilization (300ms debounce)
    const now = performance.now();
    
    // If we detect a completely new raw gesture that differs from the one we are currently evaluating
    if (rawGesture !== bufferRef.current.candidate) {
      bufferRef.current = {
        candidate: rawGesture,
        firstSeen: now
      };
    }

    let newGesture = currentGestureRef.current;

    // If the candidate gesture has been continuously detected for at least 300ms
    if (now - bufferRef.current.firstSeen >= 300) {
      newGesture = bufferRef.current.candidate;
    }

    const changed = newGesture !== currentGestureRef.current;
    prevGestureRef.current = currentGestureRef.current;
    currentGestureRef.current = newGesture;

    // One-shot gesture triggers
    let shouldSave = false;
    let shouldClear = false;
    let shouldChangeColor = false;

    if (changed && cooldownRef.current === 0) {
      if (newGesture === GESTURE.SAVE) {
        shouldSave = true;
        cooldownRef.current = 30;
      }
      if (newGesture === GESTURE.CLEAR) {
        shouldClear = true;
        cooldownRef.current = 30;
      }
      if (newGesture === GESTURE.SELECT) {
        shouldChangeColor = true;
        cooldownRef.current = 30;
      }
    }

    return {
      gesture: currentGestureRef.current,
      changed,
      shouldSave,
      shouldClear,
      shouldChangeColor,
    };
  }, []);

  const reset = useCallback(() => {
    bufferRef.current = { candidate: GESTURE.IDLE, firstSeen: 0 };
    currentGestureRef.current = GESTURE.IDLE;
    prevGestureRef.current = GESTURE.IDLE;
    cooldownRef.current = 0;
  }, []);

  return { classify, reset };
}
