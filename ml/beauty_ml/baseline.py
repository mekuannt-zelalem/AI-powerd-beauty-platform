"""Rule-based geometric baseline classifier (Report Section 3.2.3).

Thresholds follow the written class definitions in Report Table 3.1 and were set by inspecting
feature distributions; they are deliberately simple so the learned models have a clear baseline.
"""

from __future__ import annotations

import numpy as np

from . import FACE_SHAPES

OBLONG_MIN_F1 = 1.36
HEART_MAX_F5 = 0.335
HEART_MIN_F2 = 0.855
SHORT_MAX_F1 = 1.17
SQUARE_MIN_F3 = 0.81
SQUARE_MAX_F6 = 128.5


def classify_one(f: np.ndarray) -> str:
    f1, f2, f3, _f4, f5, f6 = f[:6]
    if f1 >= OBLONG_MIN_F1:
        return "oblong"
    if f5 <= HEART_MAX_F5 and f2 >= HEART_MIN_F2:
        return "heart"
    if f1 < SHORT_MAX_F1:
        return "square" if (f3 >= SQUARE_MIN_F3 or f6 <= SQUARE_MAX_F6) else "round"
    return "oval"


def predict(X: np.ndarray) -> np.ndarray:
    """Return class indices for a feature matrix of shape (N, 8)."""
    return np.array([FACE_SHAPES.index(classify_one(row)) for row in np.asarray(X)])
