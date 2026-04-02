"""
drawing_engine.py — Canvas, Strokes, Brushes & Undo/Redo
=========================================================
Manages the virtual drawing canvas, multiple brush types, stroke history,
and smooth drawing with Bézier interpolation.
"""

import cv2
import numpy as np
import copy
from typing import List, Tuple, Optional

from config import (
    CANVAS_WIDTH, CANVAS_HEIGHT,
    BRUSH_TYPES, DEFAULT_BRUSH_TYPE,
    BRUSH_SIZE_MIN, BRUSH_SIZE_MAX, BRUSH_SIZE_DEFAULT, BRUSH_SIZE_STEP,
    HIGHLIGHTER_ALPHA, AIRBRUSH_ALPHA, AIRBRUSH_SPREAD,
    SPEED_THICKNESS_ENABLED, SPEED_THICKNESS_MIN, SPEED_THICKNESS_MAX,
    SPEED_SENSITIVITY,
    COLOR_PALETTE, DEFAULT_COLOR_INDEX,
    MAX_UNDO_HISTORY,
)
from utils import (
    CoordinateSmoother, VelocityEstimator,
    lerp_points, distance, clamp,
)


class Stroke:
    """Represents a single drawn stroke for undo/redo support."""

    def __init__(self, points: list, color: tuple, thickness: int,
                 brush_type: int, alpha: float = 1.0):
        self.points = points
        self.color = color
        self.thickness = thickness
        self.brush_type = brush_type
        self.alpha = alpha


class DrawingEngine:
    """
    High-performance drawing engine with support for multiple brush types,
    Bézier smoothing, dynamic thickness, and full undo/redo history.
    """

    def __init__(self, width: int = CANVAS_WIDTH, height: int = CANVAS_HEIGHT):
        self.width = width
        self.height = height

        # Main canvas (BGRA with alpha for transparency)
        self.canvas = np.zeros((height, width, 4), dtype=np.uint8)

        # Active drawing state
        self.is_drawing = False
        self.current_stroke_points: List[Tuple[int, int]] = []
        self.prev_point: Optional[Tuple[int, int]] = None

        # Brush settings
        self.brush_type = DEFAULT_BRUSH_TYPE
        self.brush_size = BRUSH_SIZE_DEFAULT
        self.color_index = DEFAULT_COLOR_INDEX
        self.active_color = COLOR_PALETTE[self.color_index]

        # Smoothing and velocity
        self.smoother = CoordinateSmoother()
        self.velocity = VelocityEstimator()

        # Undo/Redo stacks (store canvas snapshots)
        self.undo_stack: list = []
        self.redo_stack: list = []
        self._save_initial_state()

    # ──────────────────────────────────────────────────────────────────
    # DRAWING OPERATIONS
    # ──────────────────────────────────────────────────────────────────
    def start_stroke(self):
        """Begin a new stroke. Save canvas state for undo."""
        if not self.is_drawing:
            self.is_drawing = True
            self.current_stroke_points = []
            self.prev_point = None
            self.smoother.reset()
            self.velocity.reset()
            self._push_undo()

    def add_point(self, x: int, y: int):
        """
        Add a point to the current stroke and render it on the canvas.
        Applies smoothing and velocity-based thickness.
        """
        if not self.is_drawing:
            return

        # Smooth coordinates
        sx, sy = self.smoother.smooth(x, y)
        current_point = (sx, sy)
        self.current_stroke_points.append(current_point)

        # Calculate dynamic thickness
        vel = self.velocity.update(current_point)
        if SPEED_THICKNESS_ENABLED:
            # Faster movement → thinner lines for natural brush feel
            speed_factor = clamp(1.0 - (vel * SPEED_SENSITIVITY / 50.0), 0.2, 1.0)
            thickness = int(self.brush_size * speed_factor)
            thickness = clamp(thickness, SPEED_THICKNESS_MIN, SPEED_THICKNESS_MAX)
        else:
            thickness = self.brush_size

        # Draw segment from previous point
        if self.prev_point is not None:
            self._draw_segment(self.prev_point, current_point, thickness)

        self.prev_point = current_point

    def end_stroke(self):
        """Finish the current stroke."""
        if self.is_drawing:
            self.is_drawing = False
            self.current_stroke_points = []
            self.prev_point = None
            self.smoother.reset()
            self.velocity.reset()
            # Clear redo stack when new action is taken
            self.redo_stack.clear()

    def _draw_segment(self, p1: tuple, p2: tuple, thickness: int):
        """
        Draw a segment between two points using the active brush type.
        Interpolates between points for smooth results.
        """
        # Interpolate between points for smooth coverage
        dist = distance(p1, p2)
        num_lerp = max(1, int(dist / 2))
        points = lerp_points(p1, p2, num_lerp)

        brush = self.brush_type
        color_bgra = (*self.active_color, 255)

        if brush == 0:
            # ── NORMAL PEN ──
            for pt in points:
                cv2.circle(self.canvas, pt, thickness, color_bgra, -1, cv2.LINE_AA)

        elif brush == 1:
            # ── HIGHLIGHTER (semi-transparent, wider) ──
            highlight_canvas = np.zeros_like(self.canvas)
            ht = int(thickness * 2.5)
            alpha_val = int(255 * HIGHLIGHTER_ALPHA)
            color_hl = (*self.active_color, alpha_val)

            for pt in points:
                cv2.circle(highlight_canvas, pt, ht, color_hl, -1, cv2.LINE_AA)

            # Blend highlighter onto main canvas
            mask = highlight_canvas[:, :, 3] > 0
            blend_alpha = HIGHLIGHTER_ALPHA
            for c in range(3):
                self.canvas[:, :, c] = np.where(
                    mask,
                    np.clip(
                        self.canvas[:, :, c].astype(np.float32) * (1 - blend_alpha)
                        + highlight_canvas[:, :, c].astype(np.float32) * blend_alpha,
                        0, 255
                    ).astype(np.uint8),
                    self.canvas[:, :, c]
                )
            self.canvas[:, :, 3] = np.where(
                mask,
                np.clip(self.canvas[:, :, 3].astype(np.int16) + alpha_val, 0, 255).astype(np.uint8),
                self.canvas[:, :, 3]
            )

        elif brush == 2:
            # ── AIRBRUSH (soft gradient spray) ──
            for pt in points:
                spread = thickness + AIRBRUSH_SPREAD
                overlay = np.zeros((spread * 2, spread * 2, 4), dtype=np.uint8)
                center = (spread, spread)

                # Create gradient circles
                for r in range(spread, 0, -2):
                    alpha_val = int(255 * AIRBRUSH_ALPHA * (1 - r / spread))
                    c = (*self.active_color, alpha_val)
                    cv2.circle(overlay, center, r, c, -1, cv2.LINE_AA)

                # Place overlay on canvas
                x1 = max(0, pt[0] - spread)
                y1 = max(0, pt[1] - spread)
                x2 = min(self.width, pt[0] + spread)
                y2 = min(self.height, pt[1] + spread)

                ox1 = spread - (pt[0] - x1)
                oy1 = spread - (pt[1] - y1)
                ox2 = ox1 + (x2 - x1)
                oy2 = oy1 + (y2 - y1)

                if x2 > x1 and y2 > y1 and ox2 <= overlay.shape[1] and oy2 <= overlay.shape[0]:
                    region = self.canvas[y1:y2, x1:x2]
                    spray = overlay[oy1:oy2, ox1:ox2]
                    mask = spray[:, :, 3] > 0
                    for ch in range(3):
                        alpha_blend = spray[:, :, 3].astype(np.float32) / 255.0
                        region[:, :, ch] = np.where(
                            mask,
                            np.clip(
                                region[:, :, ch].astype(np.float32) * (1 - alpha_blend)
                                + spray[:, :, ch].astype(np.float32) * alpha_blend,
                                0, 255
                            ).astype(np.uint8),
                            region[:, :, ch]
                        )
                    region[:, :, 3] = np.where(
                        mask,
                        np.clip(region[:, :, 3].astype(np.int16) + spray[:, :, 3].astype(np.int16), 0, 255).astype(np.uint8),
                        region[:, :, 3]
                    )

    # ──────────────────────────────────────────────────────────────────
    # BRUSH / COLOR MANAGEMENT
    # ──────────────────────────────────────────────────────────────────
    def set_color(self, color_index: int):
        """Set active color by palette index."""
        self.color_index = color_index % len(COLOR_PALETTE)
        self.active_color = COLOR_PALETTE[self.color_index]

    def next_color(self):
        """Cycle to the next color in the palette."""
        self.set_color(self.color_index + 1)

    def set_brush_type(self, brush_index: int):
        """Set brush type (0=Pen, 1=Highlighter, 2=Airbrush)."""
        self.brush_type = brush_index % len(BRUSH_TYPES)

    def cycle_brush(self):
        """Cycle through brush types."""
        self.set_brush_type(self.brush_type + 1)

    def increase_brush_size(self):
        """Increase brush size by one step."""
        self.brush_size = min(BRUSH_SIZE_MAX, self.brush_size + BRUSH_SIZE_STEP)

    def decrease_brush_size(self):
        """Decrease brush size by one step."""
        self.brush_size = max(BRUSH_SIZE_MIN, self.brush_size - BRUSH_SIZE_STEP)

    # ──────────────────────────────────────────────────────────────────
    # UNDO / REDO
    # ──────────────────────────────────────────────────────────────────
    def _save_initial_state(self):
        """Save the initial blank canvas state."""
        self.undo_stack.append(self.canvas.copy())

    def _push_undo(self):
        """Push current canvas state onto the undo stack."""
        if len(self.undo_stack) > MAX_UNDO_HISTORY:
            self.undo_stack.pop(0)
        self.undo_stack.append(self.canvas.copy())

    def undo(self):
        """Undo the last stroke."""
        if len(self.undo_stack) > 1:
            # Move current state to redo
            self.redo_stack.append(self.canvas.copy())
            # Pop the last saved state
            self.undo_stack.pop()  # Remove current
            self.canvas = self.undo_stack[-1].copy()
            return True
        return False

    def redo(self):
        """Redo the last undone stroke."""
        if self.redo_stack:
            self.undo_stack.append(self.canvas.copy())
            self.canvas = self.redo_stack.pop().copy()
            return True
        return False

    # ──────────────────────────────────────────────────────────────────
    # CANVAS OPERATIONS
    # ──────────────────────────────────────────────────────────────────
    def clear_canvas(self):
        """Clear the entire canvas."""
        self._push_undo()
        self.canvas = np.zeros((self.height, self.width, 4), dtype=np.uint8)
        self.redo_stack.clear()

    def get_canvas_bgr(self) -> np.ndarray:
        """Return the canvas as a BGR image (no alpha) for display compositing."""
        return self.canvas[:, :, :3]

    def get_canvas_alpha(self) -> np.ndarray:
        """Return the alpha channel mask."""
        return self.canvas[:, :, 3]

    def overlay_on_frame(self, frame: np.ndarray) -> np.ndarray:
        """
        Composite the canvas onto a video frame using alpha blending.
        Returns the blended frame.
        """
        output = frame.copy()
        alpha = self.canvas[:, :, 3].astype(np.float32) / 255.0
        canvas_bgr = self.canvas[:, :, :3]

        # Resize canvas to frame if dimensions differ
        fh, fw = frame.shape[:2]
        if (self.height != fh) or (self.width != fw):
            canvas_bgr = cv2.resize(canvas_bgr, (fw, fh))
            alpha = cv2.resize(alpha, (fw, fh))

        # Alpha blend: output = canvas * alpha + frame * (1 - alpha)
        for c in range(3):
            output[:, :, c] = np.where(
                alpha > 0.01,
                np.clip(
                    canvas_bgr[:, :, c].astype(np.float32) * alpha
                    + output[:, :, c].astype(np.float32) * (1 - alpha),
                    0, 255
                ).astype(np.uint8),
                output[:, :, c]
            )

        return output

    def export_canvas(self, filepath: str, background_color: tuple = (0, 0, 0)):
        """
        Export the canvas as a PNG file with a solid background.
        """
        export = np.full((self.height, self.width, 3), background_color, dtype=np.uint8)
        alpha = self.canvas[:, :, 3].astype(np.float32) / 255.0
        for c in range(3):
            export[:, :, c] = np.clip(
                self.canvas[:, :, c].astype(np.float32) * alpha
                + export[:, :, c].astype(np.float32) * (1 - alpha),
                0, 255
            ).astype(np.uint8)
        cv2.imwrite(filepath, export)
        return filepath

    @property
    def brush_type_name(self) -> str:
        """Current brush type name."""
        return BRUSH_TYPES[self.brush_type]

    @property
    def has_content(self) -> bool:
        """Check if canvas has any drawn content."""
        return np.any(self.canvas[:, :, 3] > 0)
