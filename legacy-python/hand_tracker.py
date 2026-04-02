"""
hand_tracker.py — MediaPipe Hand Detection & Landmark Extraction
================================================================
Uses the modern MediaPipe Tasks API (mp.tasks.vision.HandLandmarker)
for real-time hand tracking. Extracts 21 landmarks, computes finger
positions, and determines finger up/down states.
"""

import cv2
import mediapipe as mp
import numpy as np
import os
from dataclasses import dataclass, field
from typing import List, Optional, Tuple

from config import (
    MAX_NUM_HANDS,
    MIN_DETECTION_CONFIDENCE,
    MIN_TRACKING_CONFIDENCE,
    WRIST, THUMB_CMC, THUMB_MCP, THUMB_IP, THUMB_TIP,
    INDEX_MCP, INDEX_PIP, INDEX_DIP, INDEX_TIP,
    MIDDLE_MCP, MIDDLE_PIP, MIDDLE_DIP, MIDDLE_TIP,
    RING_MCP, RING_PIP, RING_DIP, RING_TIP,
    PINKY_MCP, PINKY_PIP, PINKY_DIP, PINKY_TIP,
)

# MediaPipe Tasks API imports
BaseOptions = mp.tasks.BaseOptions
HandLandmarker = mp.tasks.vision.HandLandmarker
HandLandmarkerOptions = mp.tasks.vision.HandLandmarkerOptions
VisionRunningMode = mp.tasks.vision.RunningMode

# Path to the downloaded model bundle
MODEL_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hand_landmarker.task")


@dataclass
class HandData:
    """Structured hand tracking result for a single frame."""
    detected: bool = False
    landmarks: list = field(default_factory=list)        # List of (x, y) pixel coords
    landmarks_3d: list = field(default_factory=list)     # List of (x, y, z) normalized
    finger_states: list = field(default_factory=list)    # [thumb, index, middle, ring, pinky] 1=up 0=down
    fingertip_positions: dict = field(default_factory=dict)  # {name: (x, y)}
    handedness: str = "Right"                            # "Left" or "Right"

    @property
    def index_tip(self) -> Optional[Tuple[int, int]]:
        return self.fingertip_positions.get("index")

    @property
    def middle_tip(self) -> Optional[Tuple[int, int]]:
        return self.fingertip_positions.get("middle")

    @property
    def thumb_tip(self) -> Optional[Tuple[int, int]]:
        return self.fingertip_positions.get("thumb")

    @property
    def palm_center(self) -> Optional[Tuple[int, int]]:
        """Approximate palm center from wrist + middle MCP."""
        if len(self.landmarks) > MIDDLE_MCP:
            wrist = self.landmarks[WRIST]
            mid_mcp = self.landmarks[MIDDLE_MCP]
            return ((wrist[0] + mid_mcp[0]) // 2, (wrist[1] + mid_mcp[1]) // 2)
        return None

    @property
    def fingers_up_count(self) -> int:
        return sum(self.finger_states) if self.finger_states else 0


class HandTracker:
    """
    Manages MediaPipe HandLandmarker lifecycle using the modern Tasks API.
    Processes video frames to extract hand landmark data.
    """

    def __init__(self):
        if not os.path.exists(MODEL_PATH):
            raise FileNotFoundError(
                f"Hand landmarker model not found at: {MODEL_PATH}\n"
                f"Download it from: https://storage.googleapis.com/mediapipe-models/"
                f"hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
            )

        # Configure the HandLandmarker for VIDEO mode (synchronous, per-frame)
        options = HandLandmarkerOptions(
            base_options=BaseOptions(model_asset_path=MODEL_PATH),
            running_mode=VisionRunningMode.VIDEO,
            num_hands=MAX_NUM_HANDS,
            min_hand_detection_confidence=MIN_DETECTION_CONFIDENCE,
            min_hand_presence_confidence=MIN_TRACKING_CONFIDENCE,
            min_tracking_confidence=MIN_TRACKING_CONFIDENCE,
        )

        self.landmarker = HandLandmarker.create_from_options(options)
        self._frame_timestamp_ms = 0

        # Hand connections for drawing (define manually since mp.solutions is removed)
        self.HAND_CONNECTIONS = [
            (0, 1), (1, 2), (2, 3), (3, 4),        # Thumb
            (0, 5), (5, 6), (6, 7), (7, 8),        # Index
            (0, 9), (9, 10), (10, 11), (11, 12),   # Middle
            (0, 13), (13, 14), (14, 15), (15, 16), # Ring
            (0, 17), (17, 18), (18, 19), (19, 20), # Pinky
            (5, 9), (9, 13), (13, 17),              # Palm
        ]

    def process_frame(self, frame: np.ndarray) -> HandData:
        """
        Process a BGR frame and return structured HandData.
        Uses VIDEO running mode with monotonically increasing timestamps.
        """
        hand_data = HandData()
        h, w, _ = frame.shape

        # Convert BGR to RGB for MediaPipe
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

        # Create MediaPipe Image
        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb_frame)

        # Increment timestamp (must be monotonically increasing)
        self._frame_timestamp_ms += 33  # ~30fps interval

        # Detect hand landmarks
        try:
            results = self.landmarker.detect_for_video(mp_image, self._frame_timestamp_ms)
        except Exception as e:
            return hand_data

        if not results.hand_landmarks:
            return hand_data

        # Use the first detected hand
        hand_landmarks = results.hand_landmarks[0]
        hand_data.detected = True

        # Determine handedness
        if results.handedness and len(results.handedness) > 0:
            hand_data.handedness = results.handedness[0][0].category_name

        # Extract pixel coordinates for all 21 landmarks
        landmarks_px = []
        landmarks_3d = []
        for lm in hand_landmarks:
            px_x = int(lm.x * w)
            px_y = int(lm.y * h)
            landmarks_px.append((px_x, px_y))
            landmarks_3d.append((lm.x, lm.y, lm.z))

        hand_data.landmarks = landmarks_px
        hand_data.landmarks_3d = landmarks_3d

        # Extract fingertip positions
        hand_data.fingertip_positions = {
            "thumb": landmarks_px[THUMB_TIP],
            "index": landmarks_px[INDEX_TIP],
            "middle": landmarks_px[MIDDLE_TIP],
            "ring": landmarks_px[RING_TIP],
            "pinky": landmarks_px[PINKY_TIP],
        }

        # Determine finger states
        hand_data.finger_states = self._detect_finger_states(
            landmarks_px, hand_data.handedness
        )

        return hand_data

    def _detect_finger_states(self, landmarks: list, handedness: str) -> list:
        """
        Determine which fingers are up (extended) or down (curled).
        Returns [thumb, index, middle, ring, pinky] where 1=up, 0=down.

        For fingers (index–pinky): tip Y < PIP Y means finger is up.
        For thumb: uses X-axis comparison adjusted for left/right hand.
        """
        states = []

        # ── THUMB ──
        thumb_tip = landmarks[THUMB_TIP]
        thumb_ip = landmarks[THUMB_IP]

        if handedness == "Right":
            # In mirrored webcam, a "Right" label appears on the left side
            states.append(1 if thumb_tip[0] < thumb_ip[0] else 0)
        else:
            states.append(1 if thumb_tip[0] > thumb_ip[0] else 0)

        # ── INDEX, MIDDLE, RING, PINKY ──
        finger_tips = [INDEX_TIP, MIDDLE_TIP, RING_TIP, PINKY_TIP]
        finger_pips = [INDEX_PIP, MIDDLE_PIP, RING_PIP, PINKY_PIP]

        for tip_idx, pip_idx in zip(finger_tips, finger_pips):
            tip = landmarks[tip_idx]
            pip_joint = landmarks[pip_idx]
            # Tip is above PIP joint (lower Y = higher on screen)
            states.append(1 if tip[1] < pip_joint[1] else 0)

        return states

    def draw_landmarks_on_frame(self, frame: np.ndarray, hand_data: HandData,
                                 draw_connections: bool = True,
                                 minimal: bool = False):
        """
        Draw hand landmarks on the frame for visual feedback.
        If minimal=True, only draws fingertips.
        """
        if not hand_data.detected or not hand_data.landmarks:
            return

        if minimal:
            # Draw only fingertip circles
            tips = [THUMB_TIP, INDEX_TIP, MIDDLE_TIP, RING_TIP, PINKY_TIP]
            for tip_idx in tips:
                pt = hand_data.landmarks[tip_idx]
                cv2.circle(frame, pt, 5, (100, 255, 100), -1, cv2.LINE_AA)
                cv2.circle(frame, pt, 7, (50, 200, 50), 1, cv2.LINE_AA)
        else:
            landmarks = hand_data.landmarks

            # Draw connections
            for connection in self.HAND_CONNECTIONS:
                start = landmarks[connection[0]]
                end = landmarks[connection[1]]
                cv2.line(frame, start, end, (60, 180, 80), 1, cv2.LINE_AA)

            # Draw landmark points
            tip_indices = {THUMB_TIP, INDEX_TIP, MIDDLE_TIP, RING_TIP, PINKY_TIP}
            for i, pt in enumerate(landmarks):
                color = (100, 255, 100) if i in tip_indices else (60, 150, 60)
                radius = 5 if i in tip_indices else 3
                cv2.circle(frame, pt, radius, color, -1, cv2.LINE_AA)

    def release(self):
        """Clean up MediaPipe resources."""
        if self.landmarker:
            self.landmarker.close()
