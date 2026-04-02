"""
config.py — Central Configuration for Hand Gesture Drawing Application
======================================================================
All constants, thresholds, color palettes, and settings in one place.
"""

import numpy as np

# ──────────────────────────────────────────────────────────────────────
# WINDOW & CANVAS
# ──────────────────────────────────────────────────────────────────────
WINDOW_NAME = "GestureDraw Pro"
CANVAS_WIDTH = 1280
CANVAS_HEIGHT = 720

# ──────────────────────────────────────────────────────────────────────
# CAMERA
# ──────────────────────────────────────────────────────────────────────
CAMERA_INDEX = 0
CAMERA_WIDTH = 1280
CAMERA_HEIGHT = 720
CAMERA_FPS = 30

# ──────────────────────────────────────────────────────────────────────
# MEDIAPIPE HAND TRACKING
# ──────────────────────────────────────────────────────────────────────
MAX_NUM_HANDS = 1
MIN_DETECTION_CONFIDENCE = 0.7
MIN_TRACKING_CONFIDENCE = 0.6

# Landmark indices
WRIST = 0
THUMB_CMC = 1
THUMB_MCP = 2
THUMB_IP = 3
THUMB_TIP = 4
INDEX_MCP = 5
INDEX_PIP = 6
INDEX_DIP = 7
INDEX_TIP = 8
MIDDLE_MCP = 9
MIDDLE_PIP = 10
MIDDLE_DIP = 11
MIDDLE_TIP = 12
RING_MCP = 13
RING_PIP = 14
RING_DIP = 15
RING_TIP = 16
PINKY_MCP = 17
PINKY_PIP = 18
PINKY_DIP = 19
PINKY_TIP = 20

# ──────────────────────────────────────────────────────────────────────
# GESTURE CLASSIFICATION
# ──────────────────────────────────────────────────────────────────────
GESTURE_BUFFER_FRAMES = 5          # Frames a gesture must persist
FINGER_THRESHOLD_RATIO = 0.03     # Min ratio for finger up/down detection

# Gesture names
GESTURE_IDLE = "IDLE"
GESTURE_DRAW = "DRAW"
GESTURE_ERASE = "ERASE"
GESTURE_SELECT = "SELECT"
GESTURE_SAVE = "SAVE"
GESTURE_CLEAR = "CLEAR"
GESTURE_PEACE = "PEACE"           # Alias for SELECT, also color change

# ──────────────────────────────────────────────────────────────────────
# COLOR PALETTE (BGR format for OpenCV)
# ──────────────────────────────────────────────────────────────────────
COLOR_PALETTE = [
    (58, 56, 255),      # 🔴 Vibrant Red
    (42, 111, 255),     # 🟠 Orange
    (0, 210, 255),      # 🟡 Yellow / Gold
    (80, 210, 60),      # 🟢 Green
    (200, 160, 40),     # 🔵 Teal Blue
    (255, 120, 30),     # 💙 Azure Blue
    (230, 60, 130),     # 💜 Purple
    (180, 50, 220),     # 🩷 Magenta / Pink
    (255, 255, 255),    # ⬜ White
    (180, 180, 180),    # 🩶 Light Gray
    (0, 255, 255),      # 💛 Cyan-Yellow
    (100, 220, 255),    # 🍑 Peach
]

DEFAULT_COLOR_INDEX = 0

# ──────────────────────────────────────────────────────────────────────
# BRUSH SETTINGS
# ──────────────────────────────────────────────────────────────────────
BRUSH_TYPES = ["Pen", "Highlighter", "Airbrush"]
DEFAULT_BRUSH_TYPE = 0  # Pen

BRUSH_SIZE_MIN = 2
BRUSH_SIZE_MAX = 30
BRUSH_SIZE_DEFAULT = 5
BRUSH_SIZE_STEP = 1

HIGHLIGHTER_ALPHA = 0.35
AIRBRUSH_ALPHA = 0.15
AIRBRUSH_SPREAD = 20

# Dynamic thickness
SPEED_THICKNESS_ENABLED = True
SPEED_THICKNESS_MIN = 2
SPEED_THICKNESS_MAX = 14
SPEED_SENSITIVITY = 0.5

# ──────────────────────────────────────────────────────────────────────
# ERASER SETTINGS
# ──────────────────────────────────────────────────────────────────────
ERASER_SIZE_DEFAULT = 30
ERASER_SIZE_MIN = 10
ERASER_SIZE_MAX = 80
ERASER_SIZE_STEP = 5
ERASER_COLOR = (40, 40, 40)  # Visual cursor color (dark gray ring)

# ──────────────────────────────────────────────────────────────────────
# SMOOTHING
# ──────────────────────────────────────────────────────────────────────
SMOOTHING_WINDOW = 5             # Moving average window size
BEZIER_INTERPOLATION_STEPS = 10  # Points between control points

# ──────────────────────────────────────────────────────────────────────
# UNDO / REDO
# ──────────────────────────────────────────────────────────────────────
MAX_UNDO_HISTORY = 50

# ──────────────────────────────────────────────────────────────────────
# AUTO-SAVE
# ──────────────────────────────────────────────────────────────────────
AUTO_SAVE_INTERVAL_SEC = 60
SAVE_DIRECTORY = "saves"
SAVE_FORMAT = "png"

# ──────────────────────────────────────────────────────────────────────
# UI THEME — Dark Glassmorphism
# ──────────────────────────────────────────────────────────────────────
UI_BG_COLOR = (30, 30, 35)              # Deep charcoal
UI_BG_ALPHA = 0.65                       # Toolbar transparency
UI_ACCENT_PRIMARY = (255, 120, 50)       # Warm orange accent
UI_ACCENT_SECONDARY = (100, 220, 255)    # Soft cyan accent
UI_TEXT_COLOR = (240, 240, 245)          # Off-white text
UI_TEXT_MUTED = (150, 150, 160)          # Muted gray text
UI_BORDER_COLOR = (70, 70, 80)          # Subtle border
UI_SELECTION_RING = (0, 255, 200)       # Bright teal selection
UI_DANGER_COLOR = (60, 60, 255)         # Red for warnings

# Toolbar dimensions
TOOLBAR_HEIGHT = 64
TOOLBAR_MARGIN = 12
TOOLBAR_PADDING = 16
TOOLBAR_CORNER_RADIUS = 14

# Color swatch
SWATCH_SIZE = 26
SWATCH_GAP = 8
SWATCH_BORDER = 2

# HUD
HUD_FONT_SCALE = 0.5
HUD_THICKNESS = 1
HUD_PADDING = 10

# Cursor
CURSOR_INNER_RADIUS = 6
CURSOR_OUTER_RADIUS = 12
CURSOR_GLOW_RADIUS = 20
CURSOR_GLOW_ALPHA = 0.3

# Mode badge
BADGE_HEIGHT = 28
BADGE_CORNER_RADIUS = 14
BADGE_FONT_SCALE = 0.55

# ──────────────────────────────────────────────────────────────────────
# PERFORMANCE
# ──────────────────────────────────────────────────────────────────────
TARGET_FPS = 30
FPS_SMOOTHING_WINDOW = 30    # Frames to average for FPS display

# ──────────────────────────────────────────────────────────────────────
# KEYBOARD SHORTCUTS
# ──────────────────────────────────────────────────────────────────────
KEY_QUIT = ord('q')
KEY_CLEAR = ord('c')
KEY_SAVE = ord('s')
KEY_UNDO = ord('z')
KEY_REDO = ord('y')
KEY_BRUSH_UP = ord(']')
KEY_BRUSH_DOWN = ord('[')
KEY_BRUSH_CYCLE = ord('b')
KEY_HELP = ord('h')
