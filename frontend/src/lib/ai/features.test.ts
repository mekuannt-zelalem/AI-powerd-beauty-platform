import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { computeFeatures } from "./features";
import { itaGroup, rgbToLab, itaFromLab, estimateFromPixels } from "./skinTone";
import { summarize } from "./analyzer";
import { poseFromMatrix } from "./pose";

const fixture = JSON.parse(
  readFileSync(path.resolve(__dirname, "../../../../ml/tests/fixtures/feature_fixture.json"), "utf8"),
);

describe("feature extraction parity with Python", () => {
  it("matches ml/beauty_ml/features.py", () => {
    const pts = fixture.landmarks.map(([x, y]: number[]) => ({ x, y }));
    const f = computeFeatures(pts);
    f.forEach((v, i) => expect(v).toBeCloseTo(fixture.features[i], 4));
  });
});

describe("skin tone", () => {
  it("matches the Python ITA values and groups", () => {
    fixture.skin.forEach((s: { rgb: number[]; ita: number; group: string }) => {
      const [L, , b] = rgbToLab(s.rgb[0], s.rgb[1], s.rgb[2]);
      expect(itaFromLab(L, b)).toBeCloseTo(s.ita, 2);
      expect(estimateFromPixels([s.rgb as [number, number, number]]).group).toBe(s.group);
    });
  });
  it("maps ITA thresholds", () => {
    expect(itaGroup(60)).toBe("very_light");
    expect(itaGroup(30)).toBe("intermediate");
    expect(itaGroup(0)).toBe("brown");
    expect(itaGroup(-40)).toBe("dark");
  });
});

describe("analysis aggregation", () => {
  it("averages probabilities, takes median ITA and flags low confidence", () => {
    const classes = ["oval", "round", "square", "heart", "oblong"] as const;
    const confident = summarize(
      [{ probs: [0.8, 0.1, 0.05, 0.03, 0.02], ita: 5 }, { probs: [0.7, 0.2, 0.05, 0.03, 0.02], ita: -5 }, { probs: [0.9, 0.05, 0.02, 0.02, 0.01], ita: 0 }],
      [...classes],
    );
    expect(confident.faceShape).toBe("oval");
    expect(confident.skinTone).toBe("brown");
    expect(confident.needsConfirmation).toBe(false);
    const unsure = summarize([{ probs: [0.4, 0.35, 0.1, 0.1, 0.05], ita: 30 }], [...classes]);
    expect(unsure.needsConfirmation).toBe(true);
    expect(unsure.top2?.map((t) => t.shape)).toEqual(["oval", "round"]);
  });
});

describe("pose", () => {
  it("returns zero angles for identity", () => {
    const p = poseFromMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    expect(Math.abs(p.yaw) + Math.abs(p.pitch) + Math.abs(p.roll)).toBeLessThan(1e-9);
  });
  it("detects yaw", () => {
    const a = (30 * Math.PI) / 180;
    // rotation about y, column-major
    const m = [Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1];
    expect(Math.abs(poseFromMatrix(m).yaw)).toBeCloseTo(30, 5);
  });
});
