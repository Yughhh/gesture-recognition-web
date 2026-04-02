"""
main.py — GestureDraw Pro: AI-Powered Hand Gesture Drawing Application
=======================================================================
Entry point that orchestrates all modules: webcam capture, hand tracking,
gesture classification, drawing/erasing, and UI rendering.

Usage:
    python main.py

Controls:
    Hand Gestures:
        Index finger up     → Draw
        Index + Middle up    → Select / Change color
        All fingers up       → Erase
        Closed fist          → Idle
        Thumb up             → Save
        OK gesture           → Clear canvas

    Keyboard:
        C → Clear canvas    S → Save drawing
        Z → Undo            Y → Redo
        B → Cycle brush     [ / ] → Brush size
        H → Help overlay    Q → Quit
"""

import cv2
import numpy as np
import os
import time
import sys
from datetime import datetime

from config import (
    WINDOW_NAME, CANVAS_WIDTH, CANVAS_HEIGHT,
    CAMERA_INDEX, CAMERA_WIDTH, CAMERA_HEIGHT,
    SAVE_DIRECTORY, SAVE_FORMAT,
    AUTO_SAVE_INTERVAL_SEC,
    KEY_QUIT, KEY_CLEAR, KEY_SAVE, KEY_UNDO, KEY_REDO,
    KEY_BRUSH_UP, KEY_BRUSH_DOWN, KEY_BRUSH_CYCLE, KEY_HELP,
    GESTURE_DRAW, GESTURE_ERASE, GESTURE_SELECT,
    GESTURE_IDLE, GESTURE_SAVE, GESTURE_CLEAR,
)

from hand_tracker import HandTracker
from gesture_classifier import GestureClassifier
from drawing_engine import DrawingEngine
from eraser import Eraser
from ui_manager import UIManager


class GestureDrawApp:
    """
    Main application class for GestureDraw Pro.
    Manages the main loop and coordinates all modules.
    """

    def __init__(self):
        print("\n" + "=" * 56)
        print("  GestureDraw Pro — AI-Powered Gesture Drawing")
        print("=" * 56)
        print("  Initializing modules...")

        # ── Initialize modules ──
        self.tracker = HandTracker()
        self.classifier = GestureClassifier()
        self.engine = DrawingEngine(CANVAS_WIDTH, CANVAS_HEIGHT)
        self.eraser = Eraser()
        self.ui = UIManager(CANVAS_WIDTH, CANVAS_HEIGHT)

        # ── Application state ──
        self.running = True
        self.show_help = False
        self.show_landmarks = True

        # ── Auto-save timer ──
        self.last_auto_save = time.time()

        # ── Ensure save directory exists ──
        os.makedirs(SAVE_DIRECTORY, exist_ok=True)

        # ── Camera ──
        self.cap = None

        print("  Modules loaded successfully!")
        print("-" * 56)
        print("  Press H for help | Q to quit")
        print("=" * 56 + "\n")

    def _init_camera(self) -> bool:
        """Initialize webcam capture."""
        self.cap = cv2.VideoCapture(CAMERA_INDEX)
        if not self.cap.isOpened():
            print("[ERROR] Could not open webcam. Check camera connection.")
            return False

        self.cap.set(cv2.CAP_PROP_FRAME_WIDTH, CAMERA_WIDTH)
        self.cap.set(cv2.CAP_PROP_FRAME_HEIGHT, CAMERA_HEIGHT)
        self.cap.set(cv2.CAP_PROP_FPS, 30)

        # Read actual resolution
        actual_w = int(self.cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        actual_h = int(self.cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        print(f"  Camera opened: {actual_w}x{actual_h}")
        return True

    def _save_drawing(self, auto: bool = False):
        """Save the current canvas to a PNG file."""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        prefix = "autosave" if auto else "drawing"
        filename = f"{prefix}_{timestamp}.{SAVE_FORMAT}"
        filepath = os.path.join(SAVE_DIRECTORY, filename)

        self.engine.export_canvas(filepath, background_color=(20, 20, 25))
        action = "Auto-saved" if auto else "Saved"
        print(f"  [{action}] {filepath}")
        self.ui.show_notification(f"{action}: {filename}",
                                  (100, 255, 200))

    def _handle_keyboard(self, key: int):
        """Process keyboard input."""
        if key == KEY_QUIT:
            self.running = False

        elif key == KEY_CLEAR:
            self.engine.clear_canvas()
            self.ui.show_notification("Canvas cleared", (100, 180, 255))

        elif key == KEY_SAVE:
            self._save_drawing()

        elif key == KEY_UNDO:
            if self.engine.undo():
                self.ui.show_notification("Undo", (255, 200, 80))

        elif key == KEY_REDO:
            if self.engine.redo():
                self.ui.show_notification("Redo", (255, 200, 80))

        elif key == KEY_BRUSH_CYCLE:
            self.engine.cycle_brush()
            self.ui.show_notification(
                f"Brush: {self.engine.brush_type_name}",
                (200, 160, 255)
            )

        elif key == KEY_BRUSH_UP:
            self.engine.increase_brush_size()

        elif key == KEY_BRUSH_DOWN:
            self.engine.decrease_brush_size()

        elif key == KEY_HELP:
            self.show_help = not self.show_help

    def _handle_gestures(self, gesture: str, hand_data):
        """Process gesture actions."""
        # ── DRAWING ──
        if gesture == GESTURE_DRAW and hand_data.index_tip:
            x, y = hand_data.index_tip
            if not self.engine.is_drawing:
                self.engine.start_stroke()
            self.engine.add_point(x, y)

            # Stop erasing if we were
            if self.eraser.is_erasing:
                self.eraser.stop_erase()

        elif gesture != GESTURE_DRAW and self.engine.is_drawing:
            self.engine.end_stroke()

        # ── ERASING ──
        if gesture == GESTURE_ERASE and hand_data.palm_center:
            if not self.eraser.is_erasing:
                self.eraser.start_erase()
                # Save undo state before erasing
                self.engine._push_undo()
                self.engine.redo_stack.clear()

            x, y = hand_data.palm_center
            self.eraser.erase_at(self.engine.canvas, x, y)

        elif gesture != GESTURE_ERASE and self.eraser.is_erasing:
            self.eraser.stop_erase()

        # ── SELECTION (color pick via toolbar hover) ──
        if gesture == GESTURE_SELECT and hand_data.index_tip:
            color_idx = self.ui.check_color_selection(hand_data.index_tip)
            if color_idx is not None:
                self.engine.set_color(color_idx)
                self.ui.show_notification(
                    f"Color {color_idx + 1} selected",
                    self.engine.active_color
                )

        # ── SAVE GESTURE ──
        if self.classifier.should_save():
            self._save_drawing()

        # ── CLEAR GESTURE ──
        if self.classifier.should_clear():
            self.engine.clear_canvas()
            self.ui.show_notification("Canvas cleared!", (80, 80, 255))

    def _auto_save_check(self):
        """Auto-save periodically if canvas has content."""
        now = time.time()
        if (now - self.last_auto_save >= AUTO_SAVE_INTERVAL_SEC
                and self.engine.has_content):
            self._save_drawing(auto=True)
            self.last_auto_save = now

    def run(self):
        """Main application loop."""
        if not self._init_camera():
            return

        cv2.namedWindow(WINDOW_NAME, cv2.WINDOW_NORMAL)
        cv2.resizeWindow(WINDOW_NAME, CANVAS_WIDTH, CANVAS_HEIGHT)

        try:
            while self.running:
                # ── 1. Capture frame ──
                ret, frame = self.cap.read()
                if not ret:
                    print("[WARNING] Frame capture failed, retrying...")
                    continue

                # Mirror the frame for intuitive interaction
                frame = cv2.flip(frame, 1)

                # Resize to canvas dimensions if needed
                fh, fw = frame.shape[:2]
                if fw != CANVAS_WIDTH or fh != CANVAS_HEIGHT:
                    frame = cv2.resize(frame, (CANVAS_WIDTH, CANVAS_HEIGHT))

                # ── 2. Hand tracking ──
                hand_data = self.tracker.process_frame(frame)

                # ── 3. Gesture classification ──
                gesture = self.classifier.classify(hand_data)

                # ── 4. Handle gesture actions ──
                self._handle_gestures(gesture, hand_data)

                # ── 5. Overlay canvas onto frame ──
                display = self.engine.overlay_on_frame(frame)

                # ── 6. Draw hand landmarks (minimal style) ──
                if hand_data.detected and self.show_landmarks:
                    self.tracker.draw_landmarks_on_frame(display, hand_data, minimal=True)

                # ── 7. Draw eraser cursor ──
                if gesture == GESTURE_ERASE and hand_data.palm_center:
                    self.eraser.draw_cursor(display, hand_data.palm_center)

                # ── 8. Render UI overlay ──
                gesture_name, gesture_emoji, gesture_color = self.classifier.get_gesture_info()
                cursor_pos = hand_data.index_tip if hand_data.detected else None

                self.ui.render_all(
                    display,
                    color_index=self.engine.color_index,
                    brush_type=self.engine.brush_type,
                    brush_size=self.engine.brush_size,
                    gesture=gesture,
                    gesture_name=gesture_name,
                    gesture_emoji=gesture_emoji,
                    gesture_color=gesture_color,
                    brush_name=self.engine.brush_type_name,
                    cursor_pos=cursor_pos,
                    show_help=self.show_help,
                )

                # ── 9. Display ──
                cv2.imshow(WINDOW_NAME, display)

                # ── 10. Keyboard input ──
                key = cv2.waitKey(1) & 0xFF
                if key != 255:
                    self._handle_keyboard(key)

                # ── 11. Auto-save ──
                self._auto_save_check()

        except KeyboardInterrupt:
            print("\n  [Interrupted by user]")

        finally:
            self._cleanup()

    def _cleanup(self):
        """Release all resources gracefully."""
        print("\n  Shutting down GestureDraw Pro...")

        # Save if there's content
        if self.engine.has_content:
            self._save_drawing()

        self.tracker.release()
        if self.cap:
            self.cap.release()
        cv2.destroyAllWindows()
        print("  Goodbye!\n")


# ──────────────────────────────────────────────────────────────────────
# ENTRY POINT
# ──────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    app = GestureDrawApp()
    app.run()
