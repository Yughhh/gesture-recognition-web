"""
eraser.py — Circular Eraser Tool with Visual Feedback
=====================================================
Provides a circular eraser that removes drawn content from the canvas
with adjustable size and smooth cursor visualization.
"""

import cv2
import numpy as np
from typing import Tuple

from config import (
    ERASER_SIZE_DEFAULT, ERASER_SIZE_MIN, ERASER_SIZE_MAX,
    ERASER_SIZE_STEP, ERASER_COLOR,
    CANVAS_WIDTH, CANVAS_HEIGHT,
)
from utils import CoordinateSmoother, clamp


class Eraser:
    """
    Circular eraser tool that clears drawn content from the canvas.
    Features adjustable size, smoothed position, and visual cursor.
    """

    def __init__(self):
        self.size = ERASER_SIZE_DEFAULT
        self.is_erasing = False
        self.smoother = CoordinateSmoother(window_size=3)  # Less smoothing for responsiveness
        self.current_pos = None

    def start_erase(self):
        """Begin erasing."""
        self.is_erasing = True
        self.smoother.reset()

    def erase_at(self, canvas: np.ndarray, x: int, y: int):
        """
        Erase content at (x, y) on the BGRA canvas.
        Sets alpha channel to 0 within the eraser circle radius.
        """
        sx, sy = self.smoother.smooth(x, y)
        self.current_pos = (sx, sy)

        # Create a circular mask for erasing
        h, w = canvas.shape[:2]

        # Define bounding box (clamped to canvas)
        x1 = max(0, sx - self.size)
        y1 = max(0, sy - self.size)
        x2 = min(w, sx + self.size)
        y2 = min(h, sy + self.size)

        if x2 <= x1 or y2 <= y1:
            return

        # Create circular mask within the bounding box
        region_h = y2 - y1
        region_w = x2 - x1
        yy, xx = np.ogrid[:region_h, :region_w]
        cx = sx - x1
        cy = sy - y1
        circle_mask = ((xx - cx) ** 2 + (yy - cy) ** 2) <= (self.size ** 2)

        # Clear all channels within the circle
        canvas[y1:y2, x1:x2, 0][circle_mask] = 0
        canvas[y1:y2, x1:x2, 1][circle_mask] = 0
        canvas[y1:y2, x1:x2, 2][circle_mask] = 0
        canvas[y1:y2, x1:x2, 3][circle_mask] = 0

    def stop_erase(self):
        """Stop erasing."""
        self.is_erasing = False
        self.smoother.reset()

    def draw_cursor(self, frame: np.ndarray, pos: Tuple[int, int]):
        """
        Draw the eraser cursor (dashed circle) on the display frame.
        """
        x, y = pos

        # Outer ring (dashed effect using multiple arcs)
        num_dashes = 16
        angle_step = 360 / num_dashes
        for i in range(0, num_dashes, 2):
            start_angle = int(i * angle_step)
            end_angle = int((i + 1) * angle_step)
            cv2.ellipse(frame, (x, y), (self.size, self.size),
                        0, start_angle, end_angle,
                        (200, 200, 210), 2, cv2.LINE_AA)

        # Inner crosshair
        cross_size = min(8, self.size // 3)
        cv2.line(frame, (x - cross_size, y), (x + cross_size, y),
                 (200, 200, 210), 1, cv2.LINE_AA)
        cv2.line(frame, (x, y - cross_size), (x, y + cross_size),
                 (200, 200, 210), 1, cv2.LINE_AA)

        # Size label
        label = f"{self.size * 2}px"
        cv2.putText(frame, label, (x + self.size + 5, y - 5),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.35, (180, 180, 190),
                    1, cv2.LINE_AA)

    def increase_size(self):
        """Increase eraser size."""
        self.size = min(ERASER_SIZE_MAX, self.size + ERASER_SIZE_STEP)

    def decrease_size(self):
        """Decrease eraser size."""
        self.size = max(ERASER_SIZE_MIN, self.size - ERASER_SIZE_STEP)

    def reset(self):
        """Reset eraser state."""
        self.is_erasing = False
        self.current_pos = None
        self.smoother.reset()
