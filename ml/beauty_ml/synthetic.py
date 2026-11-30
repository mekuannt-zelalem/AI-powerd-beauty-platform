"""Synthetic bootstrap dataset built by deforming the MediaPipe canonical face mesh.

Real labelled data (CelebA/FFHQ subsets and the consent-based local dataset, Report 3.2.1) is
not distributed with this repository. To make the pipeline runnable end-to-end and to produce a
deployable model for the demo, faces are generated from the canonical mesh using geometric
deformations that follow the class definitions in Report Table 3.1. Replace this data with real
landmarks via ``extract_features.py`` before reporting final accuracy.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from . import FACE_SHAPES
from .landmarks import load_canonical_face


@dataclass(frozen=True)
class ShapeParams:
    height: float    # vertical scale of the whole face
    jaw: float       # width scale of the lower face
    forehead: float  # width scale of the upper face
    chin: float      # extra width scale at the chin
    lower_h: float = 1.0  # vertical scale below the nose
    upper_h: float = 1.0  # vertical scale of the forehead


# Class prototypes relative to the canonical mesh (which is close to oval/round).
PROTOTYPES = {
    "oval":   ShapeParams(height=1.10, jaw=0.92, forehead=1.00, chin=0.95, lower_h=1.00, upper_h=1.00),
    "round":  ShapeParams(height=0.95, jaw=1.02, forehead=0.97, chin=1.12, lower_h=0.96, upper_h=1.00),
    "square": ShapeParams(height=0.97, jaw=1.14, forehead=1.06, chin=1.15, lower_h=1.00, upper_h=0.97),
    "heart":  ShapeParams(height=1.05, jaw=0.86, forehead=1.12, chin=0.78, lower_h=0.97, upper_h=1.08),
    "oblong": ShapeParams(height=1.24, jaw=1.00, forehead=1.00, chin=1.00, lower_h=1.05, upper_h=1.00),
}


def deform(face: np.ndarray, p: ShapeParams) -> np.ndarray:
    """Apply a class-style deformation to a (468, 3) mesh with y pointing up."""
    out = face.copy()
    y = face[:, 1]
    y_min, y_max = y.min(), y.max()
    w_low = np.clip((-1.0 - y) / (-1.0 - y_min), 0.0, 1.0)
    w_up = np.clip((y - 2.0) / (y_max - 2.0), 0.0, 1.0)
    w_chin = np.clip((-7.0 - y) / (-7.0 - y_min), 0.0, 1.0)
    scale_x = (1 + (p.jaw - 1) * w_low) * (1 + (p.forehead - 1) * w_up) * (1 + (p.chin - 1) * w_chin)
    out[:, 0] *= scale_x
    y_new = np.where(y < -1.0, -1.0 + (y + 1.0) * p.lower_h, y)
    y_new = np.where(y > 2.0, 2.0 + (y - 2.0) * p.upper_h, y_new)
    out[:, 1] = y_new * p.height
    return out


def _random_similarity(rng: np.random.Generator, pts: np.ndarray) -> np.ndarray:
    theta = rng.normal(0, np.radians(6))
    scale = rng.uniform(20, 60)  # cm -> arbitrary pixel scale
    rot = np.array([[np.cos(theta), -np.sin(theta)], [np.sin(theta), np.cos(theta)]])
    xy = pts[:, :2] @ rot.T * scale + rng.uniform(-200, 200, size=2)
    return np.column_stack([xy, pts[:, 2] * scale])


def generate(
    n_persons_per_class: int = 300,
    samples_per_person: int = 3,
    person_noise: float = 0.045,
    sample_noise: float = 0.01,
    landmark_jitter: float = 0.06,
    seed: int = 42,
):
    """Generate synthetic landmark sets.

    Returns:
        landmarks: (N, 468, 3) array, labels: (N,) class indices, groups: (N,) person ids.
    """
    rng = np.random.default_rng(seed)
    base = load_canonical_face()
    all_lm, labels, groups = [], [], []
    person_id = 0
    for label, shape in enumerate(FACE_SHAPES):
        proto = PROTOTYPES[shape]
        for _ in range(n_persons_per_class):
            person = ShapeParams(*(v * (1 + rng.normal(0, person_noise)) for v in vars(proto).values()))
            for _ in range(samples_per_person):
                sample = ShapeParams(*(v * (1 + rng.normal(0, sample_noise)) for v in vars(person).values()))
                face = deform(base, sample)
                face = face + rng.normal(0, landmark_jitter, size=face.shape)
                all_lm.append(_random_similarity(rng, face))
                labels.append(label)
                groups.append(person_id)
            person_id += 1
    return np.stack(all_lm), np.asarray(labels), np.asarray(groups)
