"""Landmark-based geometric features F1..F8 (Report Section 3.2.2, Table 3.2).

All features are ratios or angles, so they are invariant to translation, scale and in-plane
rotation of the face. The same computation is implemented in TypeScript in
frontend/src/lib/ai/features.ts; tests/fixtures/feature_fixture.json keeps both in sync.
"""

from __future__ import annotations

import numpy as np

from . import landmarks as L


def _dist(p: np.ndarray, q: np.ndarray) -> float:
    return float(np.linalg.norm(p - q))


def _angle_deg(vertex: np.ndarray, a: np.ndarray, b: np.ndarray) -> float:
    v1, v2 = a - vertex, b - vertex
    cos = np.dot(v1, v2) / (np.linalg.norm(v1) * np.linalg.norm(v2) + 1e-12)
    return float(np.degrees(np.arccos(np.clip(cos, -1.0, 1.0))))


def compute_features(landmarks: np.ndarray) -> np.ndarray:
    """Compute the 8-value feature vector from Face Mesh landmarks.

    Args:
        landmarks: array of shape (>=468, 2 or 3) in a metric space where x and y have the same
            unit (for MediaPipe output, multiply normalized x by image width and y by height).

    Returns:
        np.ndarray of shape (8,): [F1..F8].
    """
    pts = np.asarray(landmarks, dtype=np.float64)[:, :2]
    if pts.shape[0] < 468:
        raise ValueError("Need at least 468 landmarks")

    face_h = _dist(pts[L.FOREHEAD_TOP], pts[L.CHIN])
    cheek_w = _dist(pts[L.CHEEK_LEFT], pts[L.CHEEK_RIGHT])
    fore_w = _dist(pts[L.FOREHEAD_LEFT], pts[L.FOREHEAD_RIGHT])
    jaw_w = _dist(pts[L.JAW_LEFT], pts[L.JAW_RIGHT])
    chin_w = _dist(pts[L.CHIN_LEFT], pts[L.CHIN_RIGHT])
    jaw_angle = 0.5 * (
        _angle_deg(pts[L.JAW_LEFT], pts[L.CHEEK_LEFT], pts[L.CHIN])
        + _angle_deg(pts[L.JAW_RIGHT], pts[L.CHEEK_RIGHT], pts[L.CHIN])
    )
    lower_h = _dist(pts[L.SUBNASALE], pts[L.CHIN])
    fore_h = _dist(pts[L.FOREHEAD_TOP], pts[L.GLABELLA])

    return np.array([
        face_h / cheek_w,   # F1 elongation
        fore_w / cheek_w,   # F2 forehead prominence
        jaw_w / cheek_w,    # F3 jaw breadth
        jaw_w / fore_w,     # F4 taper forehead -> jaw
        chin_w / jaw_w,     # F5 pointed vs broad chin
        jaw_angle,          # F6 mean jaw angle (degrees)
        lower_h / face_h,   # F7 lower-face proportion
        fore_h / face_h,    # F8 forehead proportion
    ])


def normalize_landmarks(landmarks: np.ndarray) -> np.ndarray:
    """Translate to the face centre, scale by inter-cheek distance and undo in-plane roll.

    Not required for the ratio features above, but used before augmentation and for
    visualisation (Report Section 3.2.1, preprocessing step 3).
    """
    pts = np.asarray(landmarks, dtype=np.float64)[:, :2].copy()
    left, right = pts[L.CHEEK_LEFT], pts[L.CHEEK_RIGHT]
    centre = (left + right) / 2
    pts -= centre
    dx, dy = right - left
    theta = -np.arctan2(dy, dx)
    rot = np.array([[np.cos(theta), -np.sin(theta)], [np.sin(theta), np.cos(theta)]])
    pts = pts @ rot.T
    return pts / (np.hypot(dx, dy) + 1e-12)
