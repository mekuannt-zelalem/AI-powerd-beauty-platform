import json
from pathlib import Path

import numpy as np
import pytest

from beauty_ml import FACE_SHAPES, baseline, synthetic
from beauty_ml.features import compute_features, normalize_landmarks
from beauty_ml.landmarks import load_canonical_face
from beauty_ml.skin_tone import estimate, ita_group, rgb_to_lab
from beauty_ml.train import export_mlp, person_split, run

FIXTURE = Path(__file__).parent / "fixtures" / "feature_fixture.json"


def test_canonical_face_loads():
    assert load_canonical_face().shape == (468, 3)


def test_features_invariant_to_similarity_transform():
    face = load_canonical_face()[:, :2]
    theta = np.radians(15)
    rot = np.array([[np.cos(theta), -np.sin(theta)], [np.sin(theta), np.cos(theta)]])
    moved = face @ rot.T * 37.0 + np.array([120.0, -40.0])
    np.testing.assert_allclose(compute_features(face), compute_features(moved), rtol=1e-9)


def test_feature_directions_follow_class_definitions():
    base = load_canonical_face()
    f = {s: compute_features(synthetic.deform(base, p)) for s, p in synthetic.PROTOTYPES.items()}
    assert f["oblong"][0] > f["oval"][0] > f["round"][0]       # F1 elongation
    assert f["heart"][4] < f["square"][4]                       # F5 narrow chin
    assert f["square"][2] > f["heart"][2]                       # F3 jaw width
    assert f["square"][5] < f["round"][5]                       # F6 angular jaw


def test_normalize_landmarks_removes_roll_and_scale():
    face = load_canonical_face()[:, :2]
    theta = np.radians(-20)
    rot = np.array([[np.cos(theta), -np.sin(theta)], [np.sin(theta), np.cos(theta)]])
    n1, n2 = normalize_landmarks(face), normalize_landmarks(face @ rot.T * 5 + 3)
    np.testing.assert_allclose(n1, n2, atol=1e-9)


def test_person_split_has_no_leakage():
    _, y, g = synthetic.generate(n_persons_per_class=20, samples_per_person=3)
    tr, va, te = person_split(y, g, seed=1)
    assert not set(g[tr]) & set(g[va]) and not set(g[tr]) & set(g[te]) and not set(g[va]) & set(g[te])
    assert abs(len(tr) / len(y) - 0.70) < 0.08


def test_baseline_beats_chance():
    lm, y, _ = synthetic.generate(n_persons_per_class=40)
    X = np.array([compute_features(l) for l in lm])
    assert (baseline.predict(X) == y).mean() > 0.5


@pytest.mark.parametrize("rgb,group", [
    ((255, 230, 215), "very_light"),
    ((241, 194, 125), "intermediate"),
    ((198, 134, 66), "tan"),
    ((224, 172, 140), "light"),
    ((141, 85, 36), "brown"),
    ((60, 35, 25), "dark"),
])
def test_skin_tone_groups(rgb, group):
    assert estimate([rgb])[1] == group


def test_lab_conversion_reference_values():
    lab = rgb_to_lab(np.array([[255, 255, 255], [0, 0, 0]]))
    np.testing.assert_allclose(lab[0], [100, 0, 0], atol=0.05)
    np.testing.assert_allclose(lab[1], [0, 0, 0], atol=0.05)
    assert ita_group(60) == "very_light" and ita_group(-45) == "dark"


def test_training_pipeline_meets_target_and_exports(tmp_path):
    r = run(seed=3, persons=80, export=False, out_dir=tmp_path)
    assert r["test"]["mlp_64_32"]["accuracy"] >= 0.75
    assert (tmp_path / "metrics.json").exists()
    assert (tmp_path / "confusion_matrix.png").exists()


def test_exported_mlp_matches_sklearn(tmp_path):
    from beauty_ml.train import candidate_models
    lm, y, _ = synthetic.generate(n_persons_per_class=30)
    X = np.array([compute_features(l) for l in lm])
    model = candidate_models(0)["mlp_64_32"].fit(X, y)
    n = export_mlp(model, tmp_path / "m.json", {"accuracy": 0, "macro_f1": 0}, "test")
    assert n == 8 * 64 + 64 + 64 * 32 + 32 + 32 * 5 + 5
    m = json.loads((tmp_path / "m.json").read_text())
    h = (X - np.array(m["scaler"]["mean"])) / np.array(m["scaler"]["scale"])
    for layer in m["layers"]:
        h = h @ np.array(layer["kernel"]) + np.array(layer["bias"])
        if layer["activation"] == "relu":
            h = np.maximum(h, 0)
    probs = np.exp(h - h.max(1, keepdims=True))
    probs /= probs.sum(1, keepdims=True)
    np.testing.assert_allclose(probs, model.predict_proba(X), atol=1e-4)
    assert m["classes"] == FACE_SHAPES


def test_fixture_in_sync():
    data = json.loads(FIXTURE.read_text())
    np.testing.assert_allclose(compute_features(np.array(data["landmarks"])), data["features"], atol=1e-5)
