"""Train, compare and export face-shape classifiers (Report Sections 3.2.3, 3.2.4, 4.2).

Usage:
    python -m beauty_ml.train                       # synthetic bootstrap data
    python -m beauty_ml.train --features data/features.csv   # real landmarks features

The deployed model (small MLP 8-64-32-5) is exported to JSON and copied into
frontend/public/models/face_shape_mlp.json for in-browser inference.
"""

from __future__ import annotations

import argparse
import csv
import json
from pathlib import Path

import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score
from sklearn.model_selection import GroupShuffleSplit
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.utils.class_weight import compute_sample_weight

from . import FACE_SHAPES, FEATURE_NAMES, baseline, synthetic
from .features import compute_features

ROOT = Path(__file__).resolve().parent.parent
ARTIFACTS = ROOT / "artifacts"
FRONTEND_MODEL = ROOT.parent / "frontend" / "public" / "models" / "face_shape_mlp.json"


def load_features_csv(path: Path):
    """CSV with columns person_id,label,F1..F8 (produced by extract_features.py)."""
    X, y, groups = [], [], []
    with open(path, newline="") as fh:
        for row in csv.DictReader(fh):
            X.append([float(row[f]) for f in FEATURE_NAMES])
            y.append(FACE_SHAPES.index(row["label"]))
            groups.append(row["person_id"])
    return np.asarray(X), np.asarray(y), np.asarray(groups)


def synthetic_features(seed: int, persons: int):
    lm, y, groups = synthetic.generate(n_persons_per_class=persons, seed=seed)
    X = np.array([compute_features(l) for l in lm])
    return X, y, groups


def person_split(y, groups, seed: int):
    """70/15/15 split by person so nobody appears in more than one set (Report 3.2.1 step 5)."""
    idx = np.arange(len(y))
    outer = GroupShuffleSplit(n_splits=1, test_size=0.30, random_state=seed)
    train_idx, rest = next(outer.split(idx, y, groups))
    inner = GroupShuffleSplit(n_splits=1, test_size=0.50, random_state=seed)
    val_rel, test_rel = next(inner.split(rest, y[rest], groups[rest]))
    return train_idx, rest[val_rel], rest[test_rel]


def augment(X, y, rng, copies: int = 1, jitter: float = 0.01):
    """Light feature-space jitter for the training set only (Report 3.2.1 step 7).

    Horizontal mirroring leaves the symmetric ratio features unchanged, so it is implicit.
    """
    if copies <= 0:
        return X, y
    noisy = [X * (1 + rng.normal(0, jitter, size=X.shape)) for _ in range(copies)]
    return np.vstack([X, *noisy]), np.concatenate([y] * (copies + 1))


def candidate_models(seed: int):
    return {
        "logistic_regression": make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000, class_weight="balanced")),
        "svm_rbf": make_pipeline(StandardScaler(), SVC(C=3.0, gamma="scale", class_weight="balanced", probability=True, random_state=seed)),
        "random_forest": RandomForestClassifier(n_estimators=300, min_samples_leaf=2, class_weight="balanced", random_state=seed),
        "mlp_64_32": make_pipeline(StandardScaler(), MLPClassifier(
            hidden_layer_sizes=(64, 32), activation="relu", alpha=1e-3, learning_rate_init=1e-3,
            max_iter=600, early_stopping=True, validation_fraction=0.15, n_iter_no_change=25, random_state=seed,
        )),
    }


def evaluate(y_true, y_pred):
    return {
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "macro_f1": float(f1_score(y_true, y_pred, average="macro")),
        "report": classification_report(y_true, y_pred, target_names=FACE_SHAPES, output_dict=True, zero_division=0),
        "confusion_matrix": confusion_matrix(y_true, y_pred, labels=range(len(FACE_SHAPES))).tolist(),
    }


def export_mlp(pipeline, path: Path, metrics: dict, data_source: str):
    """Export scaler + MLP weights to a framework-neutral JSON file used by TensorFlow.js."""
    scaler: StandardScaler = pipeline.named_steps["standardscaler"]
    mlp: MLPClassifier = pipeline.named_steps["mlpclassifier"]
    layers = []
    for i, (W, b) in enumerate(zip(mlp.coefs_, mlp.intercepts_)):
        last = i == len(mlp.coefs_) - 1
        layers.append({
            "units": int(W.shape[1]),
            "activation": "softmax" if last else "relu",
            "kernel": np.round(W, 6).tolist(),
            "bias": np.round(b, 6).tolist(),
        })
    n_params = int(sum(W.size + b.size for W, b in zip(mlp.coefs_, mlp.intercepts_)))
    payload = {
        "format": "beauty-ar-mlp-v1",
        "classes": FACE_SHAPES,
        "features": FEATURE_NAMES,
        "scaler": {"mean": scaler.mean_.round(6).tolist(), "scale": scaler.scale_.round(6).tolist()},
        "layers": layers,
        "parameters": n_params,
        "dataSource": data_source,
        "testAccuracy": round(metrics["accuracy"], 4),
        "testMacroF1": round(metrics["macro_f1"], 4),
    }
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload))
    return n_params


def plot_confusion(cm, title, path: Path):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    fig, ax = plt.subplots(figsize=(5, 4.2))
    ax.imshow(cm, cmap="RdPu")
    ax.set_xticks(range(5), FACE_SHAPES, rotation=30)
    ax.set_yticks(range(5), FACE_SHAPES)
    for i in range(5):
        for j in range(5):
            ax.text(j, i, cm[i][j], ha="center", va="center", fontsize=9)
    ax.set_xlabel("Predicted")
    ax.set_ylabel("True")
    ax.set_title(title)
    fig.tight_layout()
    fig.savefig(path, dpi=120)
    plt.close(fig)


def run(features_csv: Path | None = None, seed: int = 42, persons: int = 300, export: bool = True, out_dir: Path = ARTIFACTS):
    if features_csv:
        X, y, groups = load_features_csv(features_csv)
        source = f"features:{features_csv.name}"
    else:
        X, y, groups = synthetic_features(seed, persons)
        source = "synthetic-canonical-mesh"
    tr, va, te = person_split(y, groups, seed)
    rng = np.random.default_rng(seed)
    X_tr, y_tr = augment(X[tr], y[tr], rng)

    results = {"data_source": source, "sizes": {"train": len(tr), "val": len(va), "test": len(te)}}
    base_val = evaluate(y[va], baseline.predict(X[va]))
    results["baseline_val"] = {k: base_val[k] for k in ("accuracy", "macro_f1")}

    val_scores, fitted = {}, {}
    for name, model in candidate_models(seed).items():
        if name.startswith("mlp"):
            model.fit(X_tr, y_tr)
        else:
            step = model.steps[-1][0] if hasattr(model, "steps") else None
            kw = {f"{step}__sample_weight": compute_sample_weight("balanced", y_tr)} if step and "logistic" not in step and "svc" not in step else {}
            model.fit(X_tr, y_tr, **kw)
        fitted[name] = model
        val_scores[name] = float(accuracy_score(y[va], model.predict(X[va])))
    results["val_accuracy"] = val_scores

    # The MLP is deployed unless another candidate is clearly better (>2 points) on validation.
    best = max(val_scores, key=val_scores.get)
    deployed = "mlp_64_32" if val_scores[best] - val_scores["mlp_64_32"] <= 0.02 else best
    results["deployed_model"] = deployed

    results["test"] = {}
    for name, model in fitted.items():
        m = evaluate(y[te], model.predict(X[te]))
        results["test"][name] = {"accuracy": m["accuracy"], "macro_f1": m["macro_f1"]}
        if name == deployed:
            results["deployed_test"] = m
    base_test = evaluate(y[te], baseline.predict(X[te]))
    results["test"]["geometric_baseline"] = {"accuracy": base_test["accuracy"], "macro_f1": base_test["macro_f1"]}

    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "metrics.json").write_text(json.dumps(results, indent=2))
    plot_confusion(results["deployed_test"]["confusion_matrix"], f"{deployed} (test)", out_dir / "confusion_matrix.png")
    plot_confusion(base_test["confusion_matrix"], "Geometric baseline (test)", out_dir / "confusion_matrix_baseline.png")

    if export and deployed == "mlp_64_32":
        n = export_mlp(fitted["mlp_64_32"], out_dir / "face_shape_mlp.json", results["deployed_test"], source)
        results["exported_parameters"] = n
        if FRONTEND_MODEL.parent.parent.exists():
            FRONTEND_MODEL.parent.mkdir(parents=True, exist_ok=True)
            FRONTEND_MODEL.write_text((out_dir / "face_shape_mlp.json").read_text())
    return results


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--features", type=Path, help="CSV of real features (person_id,label,F1..F8)")
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--persons", type=int, default=300, help="synthetic persons per class")
    ap.add_argument("--no-export", action="store_true")
    args = ap.parse_args()
    r = run(args.features, args.seed, args.persons, not args.no_export)
    print(json.dumps({k: r[k] for k in ("data_source", "sizes", "baseline_val", "val_accuracy", "deployed_model", "test")}, indent=2))
    print("Per-class report (deployed model, test set):")
    for cls in FACE_SHAPES:
        c = r["deployed_test"]["report"][cls]
        print(f"  {cls:7s} P={c['precision']:.3f} R={c['recall']:.3f} F1={c['f1-score']:.3f}")


if __name__ == "__main__":
    main()
