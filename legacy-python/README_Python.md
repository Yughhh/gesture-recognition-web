# 🎨 GestureDraw Pro — AI-Powered Hand Gesture Drawing

A production-ready real-time virtual drawing application controlled entirely by hand gestures via webcam. Built with **MediaPipe Hands** for AI-powered hand tracking and **OpenCV** for high-performance rendering.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🤖 AI Hand Tracking | MediaPipe Hands with 21-landmark detection |
| ✋ Gesture Recognition | 6 gestures with time-buffered stability |
| 🖌️ Multiple Brushes | Pen, Highlighter, Airbrush |
| 🎨 Color Palette | 12 curated colors with gesture selection |
| 🧽 Smart Eraser | Circular eraser with adjustable size |
| ↩️ Undo/Redo | Full stroke history (up to 50 actions) |
| 💾 Auto-Save | Periodic auto-save with manual export |
| ⚡ Real-Time | 30+ FPS with smoothed tracking |
| 🖥️ Modern UI | Dark glassmorphism overlay with HUD |

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Run the Application
```bash
python main.py
```

### 3. Start Drawing!
Point your index finger at the camera and draw in the air.

---

## ✋ Gesture Guide

| Gesture | Fingers | Action |
|---------|---------|--------|
| ☝️ Index only | Index up, others down | **Draw** — paint on canvas |
| ✌️ Two fingers | Index + Middle up | **Select** — pick colors from toolbar |
| 🖐️ Open palm | All fingers up | **Erase** — circular eraser |
| ✊ Closed fist | No fingers up | **Idle** — stop all actions |
| 👍 Thumb up | Thumb only | **Save** — export drawing |
| 👌 OK sign | Thumb touches index | **Clear** — clear entire canvas |

> **Tip**: Gestures must be held for ~5 frames (≈170ms) for stability. No accidental triggers!

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Q` | Quit application |
| `C` | Clear canvas |
| `S` | Save drawing |
| `Z` | Undo last stroke |
| `Y` | Redo last undo |
| `B` | Cycle brush type (Pen → Highlighter → Airbrush) |
| `[` | Decrease brush size |
| `]` | Increase brush size |
| `H` | Toggle help overlay |

---

## 🏗️ Architecture

```
GestureDraw Pro/
├── main.py                 # Application orchestrator & main loop
├── hand_tracker.py         # MediaPipe hand detection wrapper
├── gesture_classifier.py   # Time-buffered gesture state machine
├── drawing_engine.py       # Canvas, brushes, undo/redo engine
├── eraser.py               # Circular eraser with visual cursor
├── ui_manager.py           # Overlay UI (toolbar, HUD, notifications)
├── config.py               # All constants and settings
├── utils.py                # Smoothing, Bézier curves, math helpers
├── requirements.txt        # Python dependencies
└── saves/                  # Exported drawings directory
```

### Data Flow
```
Webcam → HandTracker → GestureClassifier → DrawingEngine/Eraser → UIManager → Display
```

---

## ⚙️ Configuration

All settings are centralized in `config.py`:

- **Camera**: Resolution, FPS, device index
- **Tracking**: Detection/tracking confidence thresholds
- **Gestures**: Buffer frames, finger detection sensitivity
- **Brushes**: Size range, types, dynamic thickness sensitivity
- **Eraser**: Size range, visual style
- **UI**: Colors, fonts, toolbar layout, badge styles
- **Performance**: Target FPS, smoothing windows

---

## 💡 Tips for Best Results

1. **Lighting**: Use good, even lighting for reliable hand detection
2. **Background**: A plain, contrasting background improves tracking
3. **Distance**: Keep your hand 30–80cm from the camera
4. **Gestures**: Make clear, deliberate gestures (fully extend/curl fingers)
5. **Speed**: Move your finger slowly for thicker lines, fast for thin lines

---

## 🔧 Requirements

- Python 3.8+
- Webcam
- Dependencies: `opencv-python`, `mediapipe`, `numpy`

---

## 📝 License

MIT License — free for personal and commercial use.
