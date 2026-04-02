"""
ui_manager.py — Modern Overlay UI Rendering for GestureDraw Pro
================================================================
Renders a polished dark-themed HUD overlay on top of the camera frame,
including toolbar, color palette, mode badge, FPS counter, and finger cursor.
"""

import cv2
import numpy as np
import time
from collections import deque
from typing import Tuple, Optional

from config import (
    CANVAS_WIDTH, CANVAS_HEIGHT,
    COLOR_PALETTE, BRUSH_TYPES,
    UI_BG_COLOR, UI_BG_ALPHA,
    UI_ACCENT_PRIMARY, UI_ACCENT_SECONDARY,
    UI_TEXT_COLOR, UI_TEXT_MUTED, UI_BORDER_COLOR,
    UI_SELECTION_RING, UI_DANGER_COLOR,
    TOOLBAR_HEIGHT, TOOLBAR_MARGIN, TOOLBAR_PADDING, TOOLBAR_CORNER_RADIUS,
    SWATCH_SIZE, SWATCH_GAP, SWATCH_BORDER,
    HUD_FONT_SCALE, HUD_THICKNESS, HUD_PADDING,
    CURSOR_INNER_RADIUS, CURSOR_OUTER_RADIUS, CURSOR_GLOW_RADIUS, CURSOR_GLOW_ALPHA,
    BADGE_HEIGHT, BADGE_CORNER_RADIUS, BADGE_FONT_SCALE,
    FPS_SMOOTHING_WINDOW,
    GESTURE_DRAW, GESTURE_ERASE, GESTURE_SELECT, GESTURE_IDLE,
    GESTURE_SAVE, GESTURE_CLEAR,
)
from utils import draw_rounded_rect, draw_circle_glow, put_text_centered


class UIManager:
    """
    Renders all UI overlay elements on the display frame.
    - Top toolbar with color palette, brush selector, mode badge
    - HUD with FPS, gesture info, active tool
    - Fingertip cursor with glow effect
    - Notification toasts for actions (save, clear, undo)
    """

    def __init__(self, width: int = CANVAS_WIDTH, height: int = CANVAS_HEIGHT):
        self.width = width
        self.height = height

        # FPS tracking
        self.fps_buffer = deque(maxlen=FPS_SMOOTHING_WINDOW)
        self.last_frame_time = time.time()
        self.current_fps = 0.0

        # Notification system
        self.notifications: list = []  # [(message, expire_time, color)]
        self.NOTIFICATION_DURATION = 2.0  # seconds

        # Pre-computed UI elements (cached for performance)
        self._toolbar_cache = None
        self._last_state_hash = None

    # ──────────────────────────────────────────────────────────────────
    # FPS TRACKING
    # ──────────────────────────────────────────────────────────────────
    def update_fps(self):
        """Call once per frame to update FPS counter."""
        now = time.time()
        dt = now - self.last_frame_time
        self.last_frame_time = now
        if dt > 0:
            self.fps_buffer.append(1.0 / dt)
            self.current_fps = sum(self.fps_buffer) / len(self.fps_buffer)

    # ──────────────────────────────────────────────────────────────────
    # NOTIFICATIONS
    # ──────────────────────────────────────────────────────────────────
    def show_notification(self, message: str, color: tuple = UI_ACCENT_SECONDARY):
        """Add a notification toast."""
        expire = time.time() + self.NOTIFICATION_DURATION
        self.notifications.append((message, expire, color))

    def _draw_notifications(self, frame: np.ndarray):
        """Draw active notifications on the frame."""
        now = time.time()
        # Remove expired
        self.notifications = [(m, e, c) for m, e, c in self.notifications if e > now]

        y_offset = self.height - 60
        for message, expire, color in reversed(self.notifications):
            # Fade out effect
            remaining = expire - now
            alpha = min(1.0, remaining / 0.5) * 0.8

            # Background pill
            font = cv2.FONT_HERSHEY_SIMPLEX
            text_size, _ = cv2.getTextSize(message, font, 0.55, 1)
            tw, th = text_size
            cx = self.width // 2
            x1 = cx - tw // 2 - 20
            x2 = cx + tw // 2 + 20
            y1 = y_offset - th // 2 - 12
            y2 = y_offset + th // 2 + 12

            draw_rounded_rect(frame, (x1, y1), (x2, y2), (40, 40, 48), 16, -1, alpha)
            draw_rounded_rect(frame, (x1, y1), (x2, y2), color, 16, 1, alpha)

            # Text
            overlay = frame.copy()
            cv2.putText(overlay, message, (cx - tw // 2, y_offset + th // 2),
                        font, 0.55, color, 1, cv2.LINE_AA)
            cv2.addWeighted(overlay, alpha, frame, 1 - alpha, 0, frame)

            y_offset -= 50

    # ──────────────────────────────────────────────────────────────────
    # MAIN TOOLBAR (TOP)
    # ──────────────────────────────────────────────────────────────────
    def draw_toolbar(self, frame: np.ndarray, color_index: int,
                     brush_type: int, brush_size: int, gesture: str):
        """
        Draw the top toolbar with color palette, brush info, and mode badge.
        """
        m = TOOLBAR_MARGIN
        p = TOOLBAR_PADDING
        h = TOOLBAR_HEIGHT

        # ── Toolbar background ──
        x1 = m
        y1 = m
        x2 = self.width - m
        y2 = m + h

        draw_rounded_rect(frame, (x1, y1), (x2, y2),
                          UI_BG_COLOR, TOOLBAR_CORNER_RADIUS, -1, UI_BG_ALPHA)
        draw_rounded_rect(frame, (x1, y1), (x2, y2),
                          UI_BORDER_COLOR, TOOLBAR_CORNER_RADIUS, 1, 0.5)

        # ── Logo / Title ──
        font = cv2.FONT_HERSHEY_SIMPLEX
        cv2.putText(frame, "GestureDraw", (x1 + p, y1 + h // 2 + 6),
                    font, 0.55, UI_ACCENT_PRIMARY, 1, cv2.LINE_AA)

        # ── Color Palette ──
        palette_start_x = x1 + 160
        palette_y = y1 + h // 2

        for i, color in enumerate(COLOR_PALETTE):
            cx = palette_start_x + i * (SWATCH_SIZE + SWATCH_GAP)
            cy = palette_y

            # Selection ring
            if i == color_index:
                cv2.circle(frame, (cx, cy), SWATCH_SIZE // 2 + 4,
                           UI_SELECTION_RING, 2, cv2.LINE_AA)

            # Color swatch
            cv2.circle(frame, (cx, cy), SWATCH_SIZE // 2,
                       color, -1, cv2.LINE_AA)
            cv2.circle(frame, (cx, cy), SWATCH_SIZE // 2,
                       (60, 60, 70), 1, cv2.LINE_AA)

        # ── Brush Type & Size ──
        brush_x = palette_start_x + len(COLOR_PALETTE) * (SWATCH_SIZE + SWATCH_GAP) + 20
        brush_name = BRUSH_TYPES[brush_type]

        # Brush type badge
        cv2.putText(frame, brush_name, (brush_x, y1 + h // 2 - 4),
                    font, 0.4, UI_TEXT_MUTED, 1, cv2.LINE_AA)

        # Brush size indicator (visual dot)
        size_x = brush_x + 80
        dot_radius = max(2, min(brush_size, 12))
        cv2.circle(frame, (size_x, palette_y), dot_radius,
                   COLOR_PALETTE[color_index], -1, cv2.LINE_AA)
        cv2.putText(frame, f"{brush_size}px", (size_x + 16, y1 + h // 2 + 2),
                    font, 0.35, UI_TEXT_MUTED, 1, cv2.LINE_AA)

        # ── Mode Badge (right side) ──
        self._draw_mode_badge(frame, gesture, x2 - p, y1, h)

    def _draw_mode_badge(self, frame, gesture, right_x, top_y, bar_h):
        """Draw the colored mode badge on the right side of toolbar."""
        # Color per mode
        mode_colors = {
            GESTURE_DRAW:   (80, 255, 80),
            GESTURE_ERASE:  (100, 180, 255),
            GESTURE_SELECT: (255, 200, 80),
            GESTURE_IDLE:   (150, 150, 160),
            GESTURE_SAVE:   (100, 255, 255),
            GESTURE_CLEAR:  (80, 80, 255),
        }
        mode_labels = {
            GESTURE_DRAW:   "DRAW",
            GESTURE_ERASE:  "ERASE",
            GESTURE_SELECT: "SELECT",
            GESTURE_IDLE:   "IDLE",
            GESTURE_SAVE:   "SAVE",
            GESTURE_CLEAR:  "CLEAR",
        }

        color = mode_colors.get(gesture, (150, 150, 160))
        label = mode_labels.get(gesture, "IDLE")

        font = cv2.FONT_HERSHEY_SIMPLEX
        text_size, _ = cv2.getTextSize(label, font, BADGE_FONT_SCALE, 1)
        tw = text_size[0]

        badge_w = tw + 24
        bx1 = right_x - badge_w
        by1 = top_y + (bar_h - BADGE_HEIGHT) // 2
        bx2 = right_x
        by2 = by1 + BADGE_HEIGHT

        # Badge background
        draw_rounded_rect(frame, (bx1, by1), (bx2, by2),
                          color, BADGE_CORNER_RADIUS, -1, 0.2)
        draw_rounded_rect(frame, (bx1, by1), (bx2, by2),
                          color, BADGE_CORNER_RADIUS, 1, 0.8)

        # Badge text
        text_x = bx1 + (badge_w - tw) // 2
        text_y = by1 + BADGE_HEIGHT // 2 + text_size[1] // 2
        cv2.putText(frame, label, (text_x, text_y),
                    font, BADGE_FONT_SCALE, color, 1, cv2.LINE_AA)

    # ──────────────────────────────────────────────────────────────────
    # HUD (HEADS-UP DISPLAY)
    # ──────────────────────────────────────────────────────────────────
    def draw_hud(self, frame: np.ndarray, gesture_name: str,
                 gesture_emoji: str, gesture_color: tuple,
                 brush_name: str):
        """Draw the HUD info panel (bottom-left)."""
        p = HUD_PADDING
        font = cv2.FONT_HERSHEY_SIMPLEX

        # ── FPS (top-right) ──
        fps_text = f"FPS: {int(self.current_fps)}"
        fps_color = (80, 255, 80) if self.current_fps >= 25 else (0, 180, 255)
        if self.current_fps < 15:
            fps_color = (60, 60, 255)

        cv2.putText(frame, fps_text,
                    (self.width - 120, 95),
                    font, 0.5, fps_color, 1, cv2.LINE_AA)

        # ── Gesture info (bottom-left) ──
        info_y = self.height - 50
        x_start = 20

        # Background panel
        draw_rounded_rect(frame,
                          (x_start - 8, info_y - 22),
                          (x_start + 260, info_y + 22),
                          UI_BG_COLOR, 10, -1, UI_BG_ALPHA)

        # Gesture dot
        cv2.circle(frame, (x_start + 8, info_y), 6,
                   gesture_color, -1, cv2.LINE_AA)

        # Gesture name
        cv2.putText(frame, f"Gesture: {gesture_name}",
                    (x_start + 22, info_y + 5),
                    font, 0.45, UI_TEXT_COLOR, 1, cv2.LINE_AA)

        # Active tool
        cv2.putText(frame, f"| Brush: {brush_name}",
                    (x_start + 155, info_y + 5),
                    font, 0.38, UI_TEXT_MUTED, 1, cv2.LINE_AA)

    # ──────────────────────────────────────────────────────────────────
    # FINGER CURSOR
    # ──────────────────────────────────────────────────────────────────
    def draw_cursor(self, frame: np.ndarray, pos: Tuple[int, int],
                    color: tuple, gesture: str):
        """
        Draw a glowing fingertip cursor.
        Different styles based on current gesture.
        """
        x, y = pos

        if gesture == GESTURE_DRAW:
            # Glow effect
            draw_circle_glow(frame, (x, y), CURSOR_GLOW_RADIUS,
                             color, CURSOR_GLOW_ALPHA)
            # Outer ring
            cv2.circle(frame, (x, y), CURSOR_OUTER_RADIUS,
                       color, 1, cv2.LINE_AA)
            # Inner dot
            cv2.circle(frame, (x, y), CURSOR_INNER_RADIUS,
                       color, -1, cv2.LINE_AA)

        elif gesture == GESTURE_SELECT:
            # Selection crosshair
            size = 14
            cv2.line(frame, (x - size, y), (x + size, y),
                     UI_ACCENT_SECONDARY, 1, cv2.LINE_AA)
            cv2.line(frame, (x, y - size), (x, y + size),
                     UI_ACCENT_SECONDARY, 1, cv2.LINE_AA)
            cv2.circle(frame, (x, y), 4,
                       UI_ACCENT_SECONDARY, -1, cv2.LINE_AA)

        elif gesture == GESTURE_IDLE:
            # Dim dot
            cv2.circle(frame, (x, y), 4,
                       UI_TEXT_MUTED, -1, cv2.LINE_AA)

    # ──────────────────────────────────────────────────────────────────
    # HELP OVERLAY
    # ──────────────────────────────────────────────────────────────────
    def draw_help_overlay(self, frame: np.ndarray):
        """Draw a semi-transparent help overlay with gesture & shortcut guide."""
        overlay = frame.copy()
        cv2.rectangle(overlay, (0, 0), (self.width, self.height),
                      (20, 20, 25), -1)
        cv2.addWeighted(overlay, 0.85, frame, 0.15, 0, frame)

        font = cv2.FONT_HERSHEY_SIMPLEX
        cx = self.width // 2
        y = 80

        # Title
        put_text_centered(frame, "GestureDraw Pro — Quick Reference",
                          (cx, y), 0.8, UI_ACCENT_PRIMARY, 2)

        y += 60
        sections = [
            ("HAND GESTURES", [
                ("Index finger up", "Draw"),
                ("Index + Middle up", "Select / Change Color"),
                ("All fingers up (palm)", "Erase"),
                ("Closed fist", "Idle (stop)"),
                ("Thumb up", "Save drawing"),
                ("OK gesture", "Clear canvas"),
            ]),
            ("KEYBOARD SHORTCUTS", [
                ("C", "Clear canvas"),
                ("S", "Save drawing"),
                ("Z", "Undo"),
                ("Y", "Redo"),
                ("B", "Cycle brush type"),
                ("[ / ]", "Decrease / Increase brush size"),
                ("H", "Toggle this help"),
                ("Q", "Quit"),
            ]),
        ]

        for section_title, items in sections:
            cv2.putText(frame, section_title, (cx - 200, y),
                        font, 0.55, UI_ACCENT_SECONDARY, 1, cv2.LINE_AA)
            y += 10
            cv2.line(frame, (cx - 200, y), (cx + 200, y),
                     UI_BORDER_COLOR, 1, cv2.LINE_AA)
            y += 25

            for key, action in items:
                cv2.putText(frame, key, (cx - 190, y),
                            font, 0.45, UI_TEXT_COLOR, 1, cv2.LINE_AA)
                cv2.putText(frame, action, (cx - 10, y),
                            font, 0.45, UI_TEXT_MUTED, 1, cv2.LINE_AA)
                y += 28

            y += 20

        # Footer
        put_text_centered(frame, "Press H to close",
                          (cx, self.height - 40), 0.45, UI_TEXT_MUTED, 1)

    # ──────────────────────────────────────────────────────────────────
    # COLOR SELECTION UI
    # ──────────────────────────────────────────────────────────────────
    def check_color_selection(self, pos: Tuple[int, int]) -> Optional[int]:
        """
        Check if the given position (finger tip) is hovering over a color swatch.
        Returns the color index if so, else None.
        """
        x, y = pos
        m = TOOLBAR_MARGIN
        p = TOOLBAR_PADDING
        palette_start_x = m + 160
        palette_y = m + TOOLBAR_HEIGHT // 2

        for i in range(len(COLOR_PALETTE)):
            cx = palette_start_x + i * (SWATCH_SIZE + SWATCH_GAP)
            cy = palette_y
            dist_sq = (x - cx) ** 2 + (y - cy) ** 2
            if dist_sq < (SWATCH_SIZE // 2 + 8) ** 2:
                return i
        return None

    # ──────────────────────────────────────────────────────────────────
    # COMPOSITE RENDER
    # ──────────────────────────────────────────────────────────────────
    def render_all(self, frame: np.ndarray,
                   color_index: int, brush_type: int, brush_size: int,
                   gesture: str, gesture_name: str,
                   gesture_emoji: str, gesture_color: tuple,
                   brush_name: str,
                   cursor_pos: Optional[Tuple[int, int]] = None,
                   show_help: bool = False):
        """
        Render all UI elements onto the frame.
        Call this once per frame after drawing canvas overlay.
        """
        self.update_fps()

        if show_help:
            self.draw_help_overlay(frame)
            return

        # Toolbar
        self.draw_toolbar(frame, color_index, brush_type, brush_size, gesture)

        # HUD
        self.draw_hud(frame, gesture_name, gesture_emoji, gesture_color, brush_name)

        # Cursor
        if cursor_pos:
            active_color = COLOR_PALETTE[color_index]
            self.draw_cursor(frame, cursor_pos, active_color, gesture)

        # Notifications
        self._draw_notifications(frame)
