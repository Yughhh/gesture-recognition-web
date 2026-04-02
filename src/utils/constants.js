/**
 * constants.js — Central configuration for AirCanvas Ai Web App
 */

// ── Color Palette (hex) ──
export const COLOR_PALETTE = [
  '#FF3366', // Neon Pink / Red
  '#FF9933', // Neon Orange
  '#FFEE33', // Cyber Yellow
  '#33FF66', // Acid Green
  '#00FFFF', // Electric Cyan
  '#3366FF', // Neon Blue
  '#9933FF', // Deep Violet
  '#FF33CC', // Hot Magenta
  '#FFFFFF', // Super White
  '#A0A0B0', // Metallic Gray
  '#00FF99', // Mint Glow
  '#FFCC99', // Peach Silk
];

// ── Gesture Names ──
export const GESTURE = {
  IDLE: 'IDLE',
  DRAW: 'DRAW',
  ERASE: 'ERASE',
  SELECT: 'SELECT',
  SAVE: 'SAVE',
  CLEAR: 'CLEAR',
};

// ── Gesture Display Info ──
export const GESTURE_INFO = {
  [GESTURE.IDLE]:   { label: 'Idle',   emoji: '✊', color: '#9696A0' },
  [GESTURE.DRAW]:   { label: 'Draw',   emoji: '☝️', color: '#50FF50' },
  [GESTURE.ERASE]:  { label: 'Erase',  emoji: '🖐️', color: '#64B4FF' },
  [GESTURE.SELECT]: { label: 'Select', emoji: '✌️', color: '#FFD050' },
  [GESTURE.SAVE]:   { label: 'Save',   emoji: '👍', color: '#64FFFF' },
  [GESTURE.CLEAR]:  { label: 'Clear',  emoji: '👌', color: '#FF5050' },
};

// ── Brush Settings ──
export const BRUSH = {
  SIZE_MIN: 2,
  SIZE_MAX: 30,
  SIZE_DEFAULT: 4,
};

// ── Eraser Settings ──
export const ERASER = {
  SIZE_DEFAULT: 30,
  SIZE_MIN: 10,
  SIZE_MAX: 80,
};

// ── Gesture Buffer ──
export const GESTURE_BUFFER_FRAMES = 5;

// ── Smoothing ──
export const SMOOTHING_WINDOW = 5;

// ── MediaPipe Landmark Indices ──
export const LM = {
  WRIST: 0,
  THUMB_CMC: 1, THUMB_MCP: 2, THUMB_IP: 3, THUMB_TIP: 4,
  INDEX_MCP: 5, INDEX_PIP: 6, INDEX_DIP: 7, INDEX_TIP: 8,
  MIDDLE_MCP: 9, MIDDLE_PIP: 10, MIDDLE_DIP: 11, MIDDLE_TIP: 12,
  RING_MCP: 13, RING_PIP: 14, RING_DIP: 15, RING_TIP: 16,
  PINKY_MCP: 17, PINKY_PIP: 18, PINKY_DIP: 19, PINKY_TIP: 20,
};

// ── Hand Connections for drawing skeleton ──
export const HAND_CONNECTIONS = [
  [0,1],[1,2],[2,3],[3,4],
  [0,5],[5,6],[6,7],[7,8],
  [0,9],[9,10],[10,11],[11,12],
  [0,13],[13,14],[14,15],[15,16],
  [0,17],[17,18],[18,19],[19,20],
  [5,9],[9,13],[13,17],
];
