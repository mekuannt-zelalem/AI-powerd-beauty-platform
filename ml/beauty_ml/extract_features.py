"""Extract F1..F8 from labelled face photos with MediaPipe Face Mesh (Report 3.2.1 steps 1-4).

Input CSV columns: image_path,label,person_id   (label in oval|round|square|heart|oblong)
Output CSV columns: person_id,label,F1..F8

Requires the optional dependencies in requirements-extract.txt (mediapipe, opencv-python).
Raw photos are only read, never copied; only derived features are written (privacy, Report 3.2.1).
"""

from __future__ import annotations

import argparse
import csv
from pathlib import Path

import numpy as np

from . import FACE_SHAPES, FEATURE_NAMES
from .features import compute_features

MAX_ROLL_DEG = 20
MIN_BLUR_VAR = 40.0


def main():
    import cv2  # noqa: PLC0415
    import mediapipe as mp  # noqa: PLC0415

    ap = argparse.ArgumentParser()
    ap.add_argument("labels_csv", type=Path)
    ap.add_argument("out_csv", type=Path)
    args = ap.parse_args()

    mesh = mp.solutions.face_mesh.FaceMesh(static_image_mode=True, max_num_faces=1, refine_landmarks=False)
    kept = skipped = 0
    with open(args.labels_csv, newline="") as fin, open(args.out_csv, "w", newline="") as fout:
        writer = csv.writer(fout)
        writer.writerow(["person_id", "label", *FEATURE_NAMES])
        for row in csv.DictReader(fin):
            if row["label"] not in FACE_SHAPES:
                skipped += 1
                continue
            img = cv2.imread(str(Path(args.labels_csv).parent / row["image_path"]))
            if img is None or cv2.Laplacian(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), cv2.CV_64F).var() < MIN_BLUR_VAR:
                skipped += 1
                continue
            res = mesh.process(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
            if not res.multi_face_landmarks:
                skipped += 1
                continue
            h, w = img.shape[:2]
            pts = np.array([[p.x * w, p.y * h, p.z * w] for p in res.multi_face_landmarks[0].landmark])
            dx, dy = pts[454, :2] - pts[234, :2]
            if abs(np.degrees(np.arctan2(dy, dx))) > MAX_ROLL_DEG:
                skipped += 1
                continue
            writer.writerow([row["person_id"], row["label"], *np.round(compute_features(pts), 6)])
            kept += 1
    print(f"kept={kept} skipped={skipped}")


if __name__ == "__main__":
    main()
