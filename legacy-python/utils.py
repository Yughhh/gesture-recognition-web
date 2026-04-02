"""
utils.py — Utility Functions for Smoothing, Interpolation & Math
================================================================
Provides coordinate smoothing, Bézier curve interpolation, distance
calculations, velocity estimation, and drawing helpers.
"""

import math
import numpy as np
import cv2
from collections import deque
from config import SMOOTHING_WINDOW, BEZIER_INTERPOLATION_STEPS


# ──────────────────────────────────────────────────────────────────────
# COORDINATE SMOOTHER (Moving Average)
# ──────────────────────────────────────────────────────────────────────
class CoordinateSmoother:
    """Applies a moving-average filter to (x, y) coordinates for stable tracking."""

    def __init__(self, window_size: int = SMOOTHING_WINDOW):
        self.window_size = window_size
        self.buffer_x = deque(maxlen=window_size)
        self.buffer_y = deque(maxlen=window_size)

    def smooth(self, x: int, y: int) -> tuple:
        """Add a new point and return the smoothed average."""
        self.buffer_x.append(x)
        self.buffer_y.append(y)
        avg_x = int(sum(self.buffer_x) / len(self.buffer_x))
        avg_y = int(sum(self.buffer_y) / len(self.buffer_y))
        return avg_x, avg_y

    def reset(self):
        """Clear the smoothing buffer (e.g. when gesture changes)."""
        self.buffer_x.clear()
        self.buffer_y.clear()

    @property
    def is_ready(self) -> bool:
        """True if the buffer has enough data for reliable output."""
        return len(self.buffer_x) >= 2


# ──────────────────────────────────────────────────────────────────────
# BÉZIER CURVE INTERPOLATION
# ──────────────────────────────────────────────────────────────────────
def quadratic_bezier(p0, p1, p2, num_steps: int = BEZIER_INTERPOLATION_STEPS):
    """
    Generate points along a quadratic Bézier curve.
    p0, p1, p2: control points as (x, y) tuples.
    Returns list of (x, y) integer tuples.
    """
    points = []
    for i in range(num_steps + 1):
        t = i / num_steps
        inv_t = 1 - t
        x = int(inv_t ** 2 * p0[0] + 2 * inv_t * t * p1[0] + t ** 2 * p2[0])
        y = int(inv_t ** 2 * p0[1] + 2 * inv_t * t * p1[1] + t ** 2 * p2[1])
        points.append((x, y))
    return points


def interpolate_points(points, num_steps: int = BEZIER_INTERPOLATION_STEPS):
    """
    Given a list of sequential points, interpolate between them using
    quadratic Bézier curves for smooth strokes.
    Returns a densified list of points.
    """
    if len(points) < 3:
        return points

    result = []
    for i in range(0, len(points) - 2, 2):
        p0 = points[i]
        p1 = points[i + 1]
        p2 = points[i + 2]
        bezier_pts = quadratic_bezier(p0, p1, p2, num_steps)
        result.extend(bezier_pts)

    # If odd number of points, add last segment as linear
    if len(points) % 2 == 0:
        result.append(points[-1])

    return result


def lerp_points(p1, p2, num_steps: int = 5):
    """Linear interpolation between two points."""
    points = []
    for i in range(num_steps + 1):
        t = i / num_steps
        x = int(p1[0] + (p2[0] - p1[0]) * t)
        y = int(p1[1] + (p2[1] - p1[1]) * t)
        points.append((x, y))
    return points


# ──────────────────────────────────────────────────────────────────────
# DISTANCE & VELOCITY
# ──────────────────────────────────────────────────────────────────────
def distance(p1, p2) -> float:
    """Euclidean distance between two points."""
    return math.sqrt((p1[0] - p2[0]) ** 2 + (p1[1] - p2[1]) ** 2)


class VelocityEstimator:
    """Estimates finger movement velocity for dynamic brush thickness."""

    def __init__(self, smoothing: int = 5):
        self.prev_pos = None
        self.velocities = deque(maxlen=smoothing)

    def update(self, pos) -> float:
        """Update with new position, return smoothed velocity."""
        if self.prev_pos is None:
            self.prev_pos = pos
            return 0.0

        vel = distance(self.prev_pos, pos)
        self.velocities.append(vel)
        self.prev_pos = pos
        return sum(self.velocities) / len(self.velocities)

    def reset(self):
        self.prev_pos = None
        self.velocities.clear()


# ──────────────────────────────────────────────────────────────────────
# DRAWING HELPERS
# ──────────────────────────────────────────────────────────────────────
def draw_rounded_rect(img, pt1, pt2, color, radius, thickness=-1, alpha=1.0):
    """
    Draw a rounded rectangle on an image with optional alpha blending.
    pt1: top-left corner (x, y)
    pt2: bottom-right corner (x, y)
    """
    x1, y1 = pt1
    x2, y2 = pt2

    if alpha < 1.0:
        overlay = img.copy()
        _draw_rounded_rect_solid(overlay, x1, y1, x2, y2, color, radius, thickness)
        cv2.addWeighted(overlay, alpha, img, 1 - alpha, 0, img)
    else:
        _draw_rounded_rect_solid(img, x1, y1, x2, y2, color, radius, thickness)


def _draw_rounded_rect_solid(img, x1, y1, x2, y2, color, radius, thickness):
    """Internal: draws a solid rounded rectangle."""
    # Clamp radius
    r = min(radius, (x2 - x1) // 2, (y2 - y1) // 2)

    # Draw the rectangles that form the body
    cv2.rectangle(img, (x1 + r, y1), (x2 - r, y2), color, thickness)
    cv2.rectangle(img, (x1, y1 + r), (x2, y2 - r), color, thickness)

    if thickness == -1:
        # Fill corner arcs
        cv2.ellipse(img, (x1 + r, y1 + r), (r, r), 180, 0, 90, color, -1)
        cv2.ellipse(img, (x2 - r, y1 + r), (r, r), 270, 0, 90, color, -1)
        cv2.ellipse(img, (x1 + r, y2 - r), (r, r), 90, 0, 90, color, -1)
        cv2.ellipse(img, (x2 - r, y2 - r), (r, r), 0, 0, 90, color, -1)
    else:
        # Draw corner arcs as lines
        cv2.ellipse(img, (x1 + r, y1 + r), (r, r), 180, 0, 90, color, thickness)
        cv2.ellipse(img, (x2 - r, y1 + r), (r, r), 270, 0, 90, color, thickness)
        cv2.ellipse(img, (x1 + r, y2 - r), (r, r), 90, 0, 90, color, thickness)
        cv2.ellipse(img, (x2 - r, y2 - r), (r, r), 0, 0, 90, color, thickness)


def draw_circle_glow(img, center, radius, color, alpha=0.3):
    """Draw a soft glowing circle for cursor effects."""
    overlay = img.copy()
    cv2.circle(overlay, center, radius, color, -1, cv2.LINE_AA)
    cv2.addWeighted(overlay, alpha, img, 1 - alpha, 0, img)


def put_text_centered(img, text, center, font_scale, color, thickness=1):
    """Draw text centered at a given point."""
    font = cv2.FONT_HERSHEY_SIMPLEX
    text_size, _ = cv2.getTextSize(text, font, font_scale, thickness)
    text_x = center[0] - text_size[0] // 2
    text_y = center[1] + text_size[1] // 2
    cv2.putText(img, text, (text_x, text_y), font, font_scale, color,
                thickness, cv2.LINE_AA)


def clamp(value, min_val, max_val):
    """Clamp a value between min and max."""
    return max(min_val, min(max_val, value))
