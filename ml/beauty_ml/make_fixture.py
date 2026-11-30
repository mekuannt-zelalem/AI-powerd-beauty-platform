"""Write tests/fixtures/feature_fixture.json used by both Python and TypeScript tests."""

import json
from pathlib import Path

import numpy as np

from . import synthetic
from .features import compute_features
from .landmarks import load_canonical_face
from .skin_tone import estimate

OUT = Path(__file__).resolve().parent.parent / "tests" / "fixtures" / "feature_fixture.json"


def main():
    face = synthetic.deform(load_canonical_face(), synthetic.PROTOTYPES["heart"])
    xy = face[:, :2] * np.array([30.0, -30.0]) + np.array([320.0, 240.0])  # image coords, y down
    skin = [[224, 172, 140], [141, 85, 36], [92, 51, 23], [255, 224, 196]]
    data = {
        "landmarks": np.round(xy, 4).tolist(),
        "features": np.round(compute_features(xy), 6).tolist(),
        "skin": [{"rgb": c, "ita": round(estimate([c])[0], 4), "group": estimate([c])[1]} for c in skin],
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data))
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()
