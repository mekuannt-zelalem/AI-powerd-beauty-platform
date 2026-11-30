"""MediaPipe Face Mesh landmark indices used by the feature extractor (Report Table 3.2)."""

from pathlib import Path

import numpy as np

FOREHEAD_TOP = 10
CHIN = 152
CHEEK_LEFT, CHEEK_RIGHT = 234, 454
FOREHEAD_LEFT, FOREHEAD_RIGHT = 54, 284
JAW_LEFT, JAW_RIGHT = 172, 397
CHIN_LEFT, CHIN_RIGHT = 176, 400
GLABELLA = 9
SUBNASALE = 2

USED_INDICES = sorted({
    FOREHEAD_TOP, CHIN, CHEEK_LEFT, CHEEK_RIGHT, FOREHEAD_LEFT, FOREHEAD_RIGHT,
    JAW_LEFT, JAW_RIGHT, CHIN_LEFT, CHIN_RIGHT, GLABELLA, SUBNASALE,
})

CANONICAL_OBJ = Path(__file__).resolve().parent.parent / "data" / "canonical_face_model.obj"


def load_canonical_face(path: Path = CANONICAL_OBJ) -> np.ndarray:
    """Return the 468x3 MediaPipe canonical face mesh (x right, y up, units in cm)."""
    verts = [
        [float(v) for v in line.split()[1:4]]
        for line in path.read_text().splitlines()
        if line.startswith("v ")
    ]
    arr = np.asarray(verts, dtype=np.float64)
    if arr.shape != (468, 3):
        raise ValueError(f"Expected 468 vertices, got {arr.shape}")
    return arr
