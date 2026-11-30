"""Skin-tone estimation with the Individual Typology Angle (Report Section 3.2.1).

ITA = arctan((L* - 50) / b*) * 180 / pi, grouped with the thresholds of Del Bino & Bernerd (2013).
The same logic runs in the browser (frontend/src/lib/ai/skinTone.ts).
"""

from __future__ import annotations

import numpy as np

SKIN_TONE_GROUPS = ["very_light", "light", "intermediate", "tan", "brown", "dark"]
# Lower bounds (degrees) for each group, from lightest to darkest.
ITA_THRESHOLDS = [(55.0, "very_light"), (41.0, "light"), (28.0, "intermediate"), (10.0, "tan"), (-30.0, "brown")]


def gray_world(rgb: np.ndarray) -> np.ndarray:
    """Gray-world white balance for an (N, 3) array of RGB values in [0, 255]."""
    rgb = np.asarray(rgb, dtype=np.float64)
    means = rgb.mean(axis=0)
    gain = means.mean() / np.maximum(means, 1e-6)
    return np.clip(rgb * gain, 0, 255)


def rgb_to_lab(rgb: np.ndarray) -> np.ndarray:
    """Convert sRGB values (N, 3) in [0, 255] to CIELAB (D65)."""
    c = np.asarray(rgb, dtype=np.float64) / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    m = np.array([[0.4124564, 0.3575761, 0.1804375],
                  [0.2126729, 0.7151522, 0.0721750],
                  [0.0193339, 0.1191920, 0.9503041]])
    xyz = c @ m.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 216 / 24389, np.cbrt(xyz), (24389 / 27 * xyz + 16) / 116)
    L = 116 * f[:, 1] - 16
    a = 500 * (f[:, 0] - f[:, 1])
    b = 200 * (f[:, 1] - f[:, 2])
    return np.column_stack([L, a, b])


def ita_from_lab(L: float, b: float) -> float:
    return float(np.degrees(np.arctan2(L - 50.0, b)))


def ita_group(ita: float) -> str:
    for bound, name in ITA_THRESHOLDS:
        if ita > bound:
            return name
    return "dark"


def estimate(skin_pixels_rgb: np.ndarray, white_balance: bool = False):
    """Estimate (ita, group) from RGB pixels sampled from cheeks/forehead.

    Uses the median L* and b* for robustness against highlights and shadows.
    """
    px = np.asarray(skin_pixels_rgb, dtype=np.float64).reshape(-1, 3)
    if white_balance:
        px = gray_world(px)
    lab = rgb_to_lab(px)
    ita = ita_from_lab(float(np.median(lab[:, 0])), float(np.median(lab[:, 2])))
    return ita, ita_group(ita)
