"""
gesture_classifier.py — Gesture Recognition with Time-Buffered State Machine
=============================================================================
Classifies hand gestures based on finger states with temporal stability.
Gestures must persist for N frames before being activated to prevent flickering.
"""

from collections import deque
from config import (
    GESTURE_BUFFER_FRAMES,
    GESTURE_IDLE, GESTURE_DRAW, GESTURE_ERASE,
    GESTURE_SELECT, GESTURE_SAVE, GESTURE_CLEAR,
    INDEX_TIP, MIDDLE_TIP, THUMB_TIP, THUMB_IP,
    INDEX_PIP, MIDDLE_PIP,
)
from hand_tracker import HandData
from utils import distance


class GestureClassifier:
    """
    Classifies hand gestures from finger states with time-buffered stability.

    Supported gestures:
        DRAW   — Index finger only up         → Drawing mode
        SELECT — Index + Middle fingers up     → Selection / color pick
        ERASE  — All fingers up (open palm)    → Eraser mode
        IDLE   — Fist (no fingers up)          → Stop all actions
        SAVE   — Thumb up only                 → Save drawing
        CLEAR  — OK gesture (thumb+index ring) → Clear canvas
    """

    # Gesture display info: (name, emoji, color_bgr)
    GESTURE_INFO = {
        GESTURE_IDLE:   ("Idle",    "✊", (150, 150, 160)),
        GESTURE_DRAW:   ("Draw",    "☝️", (80, 255, 80)),
        GESTURE_ERASE:  ("Erase",   "🖐️", (100, 180, 255)),
        GESTURE_SELECT: ("Select",  "✌️", (255, 200, 80)),
        GESTURE_SAVE:   ("Save",    "👍", (100, 255, 255)),
        GESTURE_CLEAR:  ("Clear",   "👌", (80, 80, 255)),
    }

    def __init__(self, buffer_frames: int = GESTURE_BUFFER_FRAMES):
        self.buffer_frames = buffer_frames
        self.gesture_buffer = deque(maxlen=buffer_frames)
        self.current_gesture = GESTURE_IDLE
        self.previous_gesture = GESTURE_IDLE
        self._gesture_just_changed = False

        # Cooldown for one-shot gestures (save, clear)
        self._action_cooldown = 0
        self.ACTION_COOLDOWN_FRAMES = 30  # ~1 second at 30fps

    def classify(self, hand_data: HandData) -> str:
        """
        Classify the current gesture from hand data and apply time-buffering.
        Returns the stable gesture name.
        """
        # Tick cooldown
        if self._action_cooldown > 0:
            self._action_cooldown -= 1

        if not hand_data.detected:
            raw_gesture = GESTURE_IDLE
        else:
            raw_gesture = self._classify_raw(hand_data)

        # Time-buffering: add to buffer
        self.gesture_buffer.append(raw_gesture)

        # Check stability: the same gesture must fill the buffer
        if len(self.gesture_buffer) >= self.buffer_frames:
            if all(g == self.gesture_buffer[-1] for g in self.gesture_buffer):
                new_gesture = self.gesture_buffer[-1]
            else:
                new_gesture = self.current_gesture  # Keep current if unstable
        else:
            new_gesture = self.current_gesture

        # Track changes
        self.previous_gesture = self.current_gesture
        self._gesture_just_changed = (new_gesture != self.current_gesture)
        self.current_gesture = new_gesture

        return self.current_gesture

    def _classify_raw(self, hand_data: HandData) -> str:
        """
        Classify gesture from finger states without buffering.
        finger_states: [thumb, index, middle, ring, pinky]
        """
        states = hand_data.finger_states
        if not states or len(states) < 5:
            return GESTURE_IDLE

        thumb, index, middle, ring, pinky = states

        # ── OK GESTURE (thumb tip touches index tip) ──
        if hand_data.thumb_tip and hand_data.index_tip:
            thumb_index_dist = distance(hand_data.thumb_tip, hand_data.index_tip)
            # If thumb and index tips are very close + other fingers up
            if thumb_index_dist < 40 and middle == 1 and ring == 1:
                return GESTURE_CLEAR

        # ── FIST: no fingers up → IDLE ──
        if thumb == 0 and index == 0 and middle == 0 and ring == 0 and pinky == 0:
            return GESTURE_IDLE

        # ── THUMB UP ONLY → SAVE ──
        if thumb == 1 and index == 0 and middle == 0 and ring == 0 and pinky == 0:
            return GESTURE_SAVE

        # ── INDEX ONLY → DRAW ──
        if index == 1 and middle == 0 and ring == 0 and pinky == 0:
            return GESTURE_DRAW

        # ── INDEX + MIDDLE → SELECT ──
        if index == 1 and middle == 1 and ring == 0 and pinky == 0:
            return GESTURE_SELECT

        # ── ALL FINGERS UP (open palm) → ERASE ──
        if index == 1 and middle == 1 and ring == 1 and pinky == 1:
            return GESTURE_ERASE

        # ── 3 fingers (no specific mapping) → keep current ──
        return GESTURE_IDLE

    @property
    def gesture_just_changed(self) -> bool:
        """True on the frame when the gesture transitions."""
        return self._gesture_just_changed

    @property
    def is_drawing(self) -> bool:
        return self.current_gesture == GESTURE_DRAW

    @property
    def is_erasing(self) -> bool:
        return self.current_gesture == GESTURE_ERASE

    @property
    def is_selecting(self) -> bool:
        return self.current_gesture == GESTURE_SELECT

    @property
    def is_idle(self) -> bool:
        return self.current_gesture == GESTURE_IDLE

    def should_save(self) -> bool:
        """Returns True once when save gesture is first detected."""
        if (self.current_gesture == GESTURE_SAVE
                and self._gesture_just_changed
                and self._action_cooldown == 0):
            self._action_cooldown = self.ACTION_COOLDOWN_FRAMES
            return True
        return False

    def should_clear(self) -> bool:
        """Returns True once when clear gesture is first detected."""
        if (self.current_gesture == GESTURE_CLEAR
                and self._gesture_just_changed
                and self._action_cooldown == 0):
            self._action_cooldown = self.ACTION_COOLDOWN_FRAMES
            return True
        return False

    def get_gesture_info(self) -> tuple:
        """Returns (name, emoji, color_bgr) for the current gesture."""
        return self.GESTURE_INFO.get(
            self.current_gesture,
            ("Unknown", "?", (180, 180, 180))
        )

    def reset(self):
        """Reset gesture state."""
        self.gesture_buffer.clear()
        self.current_gesture = GESTURE_IDLE
        self.previous_gesture = GESTURE_IDLE
        self._gesture_just_changed = False
        self._action_cooldown = 0
