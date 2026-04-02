/**
 * fingerUtils.js — Finger state detection & gesture classification utilities
 */
import { LM, GESTURE } from './constants';

/**
 * Determine which fingers are up/down from landmarks.
 * @param {Array} landmarks - Array of {x, y, z} normalized landmarks (21 points)
 * @param {string} handedness - "Left" or "Right"
 * @returns {boolean[]} [thumb, index, middle, ring, pinky] — true = up
 */
export function getFingerStates(landmarks, handedness = 'Right') {
  if (!landmarks || landmarks.length < 21) return [false, false, false, false, false];

  const states = [];

  // Thumb: compare x-axis (lateral movement)
  const thumbTip = landmarks[LM.THUMB_TIP];
  const thumbIp  = landmarks[LM.THUMB_IP];

  if (handedness === 'Right') {
    // Mirrored webcam: right hand appears on left
    states.push(thumbTip.x > thumbIp.x);
  } else {
    states.push(thumbTip.x < thumbIp.x);
  }

  // Index, Middle, Ring, Pinky
  const fingers = [
    { tip: LM.INDEX_TIP, pip: LM.INDEX_PIP, mcp: LM.INDEX_MCP },
    { tip: LM.MIDDLE_TIP, pip: LM.MIDDLE_PIP, mcp: LM.MIDDLE_MCP },
    { tip: LM.RING_TIP, pip: LM.RING_PIP, mcp: LM.RING_MCP },
    { tip: LM.PINKY_TIP, pip: LM.PINKY_PIP, mcp: LM.PINKY_MCP },
  ];

  const wrist = landmarks[LM.WRIST];

  for (const finger of fingers) {
    const tip = landmarks[finger.tip];
    const pip = landmarks[finger.pip];
    
    // Instead of relying on y-coordinates (which fail if the camera looks down or the hand points horizontally),
    // we use the anatomical rule that a curled finger's tip bends BACK towards the base of the hand (wrist).
    // Therefore, if a finger is extended, its tip is further from the wrist than its PIP joint.
    const tipDist = landmarkDistance(tip, wrist);
    const pipDist = landmarkDistance(pip, wrist);
    
    let isUp = tipDist > pipDist;
    states.push(isUp);
  }

  return states;
}

/**
 * Calculate simple 2D distance between two landmark points.
 */
export function landmarkDistance(lm1, lm2) {
  // Use a simple 16:9 aspect ratio approximation to square the coordinate space
  const dx = (lm1.x - lm2.x) * 1.777;
  const dy = lm1.y - lm2.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Classify a raw gesture from finger states.
 * @param {boolean[]} fingerStates - [thumb, index, middle, ring, pinky]
 * @param {Array} landmarks - Full 21-point landmarks for special gesture detection
 * @returns {string} Gesture name
 */
export function classifyGesture(fingerStates, landmarks) {
  if (!fingerStates || fingerStates.length < 5) return GESTURE.IDLE;

  const [thumb, index, middle, ring, pinky] = fingerStates;

  // OK gesture (Clear screen): thumb and index tips pinched + other fingers fully extended up
  if (landmarks && landmarks.length >= 21) {
    const thumbIndexDist = landmarkDistance(
      landmarks[LM.THUMB_TIP],
      landmarks[LM.INDEX_TIP]
    );
    // Pinched thumb and index + open palm requirement
    if (thumbIndexDist < 0.05 && middle && ring && pinky) {
      const middleTipToWrist = landmarkDistance(landmarks[LM.MIDDLE_TIP], landmarks[LM.WRIST]);
      const middleMcpToWrist = landmarkDistance(landmarks[LM.MIDDLE_MCP], landmarks[LM.WRIST]);
      if (middleTipToWrist > middleMcpToWrist * 1.3) {
        return GESTURE.CLEAR;
      }
    }
  }

  // Fist: nothing up
  if (!thumb && !index && !middle && !ring && !pinky) {
    return GESTURE.IDLE;
  }

  // Thumb up only
  if (thumb && !index && !middle && !ring && !pinky) {
    return GESTURE.SAVE;
  }

  // Index only → Draw
  if (index && !middle && !ring && !pinky) {
    return GESTURE.DRAW;
  }

  // Index + Middle → Select
  if (index && middle && !ring && !pinky) {
    return GESTURE.SELECT;
  }

  // All fingers up (open palm) → Erase
  if (index && middle && ring && pinky) {
    if (landmarks && landmarks.length >= 21) {
      // Enforce physical extension: ensures hand is genuinely open and not foreshortened towards camera
      const middleTipToWrist = landmarkDistance(landmarks[LM.MIDDLE_TIP], landmarks[LM.WRIST]);
      const middleMcpToWrist = landmarkDistance(landmarks[LM.MIDDLE_MCP], landmarks[LM.WRIST]);
      
      const ringTipToWrist = landmarkDistance(landmarks[LM.RING_TIP], landmarks[LM.WRIST]);
      const ringMcpToWrist = landmarkDistance(landmarks[LM.RING_MCP], landmarks[LM.WRIST]);

      if (middleTipToWrist > middleMcpToWrist * 1.3 && ringTipToWrist > ringMcpToWrist * 1.3) {
        return GESTURE.ERASE;
      }
    }
  }

  return GESTURE.IDLE;
}

/**
 * Convert normalized landmark to pixel coordinates.
 */
export function landmarkToPixel(landmark, width, height) {
  return {
    x: landmark.x * width,
    y: landmark.y * height,
  };
}
