/**
 * Three.js renderer for glasses and earrings. The scene uses an orthographic camera in image
 * pixel space (y flipped up) and MediaPipe's facial transformation matrix for head rotation.
 * An invisible head occluder hides temple arms that pass behind the head.
 */
import * as THREE from "three";
import type { AppliedItem } from "../types";
import type { Point } from "../ai/features";

type Outline = (s: THREE.Shape | THREE.Path, scale: number) => void;

function roundedRect(w: number, h: number, r: number): Outline {
  return (s, k) => {
    const W = (w * k) / 2;
    const H = (h * k) / 2;
    const R = r * k;
    s.moveTo(-W + R, -H);
    s.lineTo(W - R, -H); s.quadraticCurveTo(W, -H, W, -H + R);
    s.lineTo(W, H - R); s.quadraticCurveTo(W, H, W - R, H);
    s.lineTo(-W + R, H); s.quadraticCurveTo(-W, H, -W, H - R);
    s.lineTo(-W, -H + R); s.quadraticCurveTo(-W, -H, -W + R, -H);
  };
}

const circle = (r: number): Outline => (s, k) => { s.absarc(0, 0, r * k, 0, Math.PI * 2, false); };

const catEye: Outline = (s, k) => {
  // Drawn for the right lens (outer side = +x); mirrored for the left lens.
  s.moveTo(-0.15 * k, 0.02 * k);
  s.bezierCurveTo(-0.15 * k, 0.11 * k, -0.02 * k, 0.12 * k, 0.12 * k, 0.13 * k);
  s.bezierCurveTo(0.2 * k, 0.135 * k, 0.19 * k, 0.05 * k, 0.15 * k, -0.04 * k);
  s.bezierCurveTo(0.1 * k, -0.12 * k, -0.12 * k, -0.12 * k, -0.15 * k, 0.02 * k);
};

const aviator: Outline = (s, k) => {
  s.moveTo(-0.15 * k, 0.08 * k);
  s.bezierCurveTo(-0.05 * k, 0.12 * k, 0.12 * k, 0.12 * k, 0.16 * k, 0.07 * k);
  s.bezierCurveTo(0.2 * k, 0.0, 0.12 * k, -0.15 * k, 0.0, -0.13 * k);
  s.bezierCurveTo(-0.12 * k, -0.11 * k, -0.17 * k, 0.0, -0.15 * k, 0.08 * k);
};

const OUTLINES: Record<string, { outline: Outline; thickness: number; lensX: number }> = {
  round: { outline: circle(0.135), thickness: 0.012, lensX: 0.205 },
  rectangle: { outline: roundedRect(0.33, 0.19, 0.03), thickness: 0.016, lensX: 0.215 },
  square: { outline: roundedRect(0.37, 0.29, 0.06), thickness: 0.022, lensX: 0.23 },
  "cat-eye": { outline: catEye, thickness: 0.02, lensX: 0.215 },
  aviator: { outline: aviator, thickness: 0.008, lensX: 0.22 },
  browline: { outline: roundedRect(0.33, 0.22, 0.05), thickness: 0.008, lensX: 0.215 },
};

function lensRing(def: typeof OUTLINES[string], mirror: boolean, color: THREE.Color) {
  const outer = new THREE.Shape();
  def.outline(outer, 1);
  const hole = new THREE.Path();
  def.outline(hole, 1 - def.thickness * 6);
  outer.holes.push(hole);
  const ringGeo = new THREE.ExtrudeGeometry(outer, { depth: 0.012, bevelEnabled: false, curveSegments: 32 });
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.35 }));
  const lensShape = new THREE.Shape();
  def.outline(lensShape, 1 - def.thickness * 6);
  const lens = new THREE.Mesh(
    new THREE.ShapeGeometry(lensShape, 32),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0, clearcoat: 1,
    }),
  );
  lens.position.z = 0.006;
  const g = new THREE.Group();
  g.add(ring, lens);
  if (mirror) g.scale.x = -1;
  return g;
}

export function buildGlasses(style: string | null, hex: string) {
  const def = OUTLINES[style || "rectangle"] || OUTLINES.rectangle;
  const color = new THREE.Color(hex);
  const frameMat = new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.35 });
  const g = new THREE.Group();
  const right = lensRing(def, false, color);
  right.position.x = def.lensX;
  const left = lensRing(def, true, color);
  left.position.x = -def.lensX;
  g.add(right, left);

  const bridgeW = def.lensX * 2 - 0.27;
  const bridge = new THREE.Mesh(new THREE.TorusGeometry(Math.max(bridgeW / 2, 0.035), 0.007, 8, 24, Math.PI), frameMat);
  bridge.position.set(0, 0.035, 0.006);
  g.add(bridge);

  if (style === "browline") {
    [-1, 1].forEach((side) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.045, 0.02), new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.5 }));
      bar.position.set(side * def.lensX, 0.085, 0.01);
      g.add(bar);
    });
  }

  // Temple arms run backwards (-z) from the outer edge of each lens towards the ears.
  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.55), frameMat);
    arm.position.set(side * (def.lensX + 0.17), 0.06, -0.27);
    g.add(arm);
  });
  g.scale.setScalar(1.12);
  return g;
}

function earringMesh(style: string | null, hex: string) {
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex), metalness: style === "stud" ? 0.1 : 0.85, roughness: style === "stud" ? 0.25 : 0.25,
  });
  const g = new THREE.Group();
  const stud = new THREE.Mesh(new THREE.SphereGeometry(0.014, 16, 16), mat);
  switch (style) {
    case "stud":
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.022, 24, 24), mat));
      break;
    case "hoop":
    case "hoop-large": {
      const r = style === "hoop" ? 0.045 : 0.085;
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(r, 0.005, 12, 48), mat);
      hoop.position.y = -r;
      hoop.rotation.y = Math.PI / 2;
      g.add(hoop);
      break;
    }
    case "drop": {
      g.add(stud);
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.04), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.2 }));
      chain.position.y = -0.025;
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.022, 24, 24), mat);
      gem.scale.y = 1.6;
      gem.position.y = -0.07;
      g.add(chain, gem);
      break;
    }
    case "cross": {
      g.add(stud);
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.075, 0.006), mat);
      v.position.y = -0.055;
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.006), mat);
      h.position.y = -0.045;
      [[-0.025, -0.045], [0.025, -0.045], [0, -0.092]].forEach(([x, y]) => {
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 12), mat);
        knob.position.set(x, y, 0);
        g.add(knob);
      });
      g.add(v, h);
      break;
    }
    case "chandelier":
    default: {
      g.add(stud);
      const top = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.003, 8, 24), mat);
      top.position.y = -0.035;
      top.rotation.y = Math.PI / 2;
      g.add(top);
      [-0.025, -0.0125, 0, 0.0125, 0.025].forEach((z, i) => {
        const len = 0.03 + (2 - Math.abs(i - 2)) * 0.012;
        const drop = new THREE.Mesh(new THREE.ConeGeometry(0.006, len, 10), mat);
        drop.rotation.x = Math.PI;
        drop.position.set(0, -0.06 - len / 2, z);
        g.add(drop);
      });
      break;
    }
  }
  return g;
}

export class AccessoryRenderer {
  private renderer: THREE.WebGLRenderer;

  private camera: THREE.OrthographicCamera;

  private glassesScene = new THREE.Scene();

  private earringScene = new THREE.Scene();

  private head = new THREE.Group();

  private occluder: THREE.Mesh;

  private glasses: THREE.Group | null = null;

  private earrings: THREE.Group[] = [];

  private glassesKey = "";

  private earringKey = "";

  // Smoothed head rotation – raw per-frame matrices jitter when the head moves.
  private smoothQ = new THREE.Quaternion();

  private smoothInit = false;

  private static readonly SMOOTH = 0.35;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.autoClear = false;
    this.camera = new THREE.OrthographicCamera(0, 1, 0, -1, -5000, 5000);
    [this.glassesScene, this.earringScene].forEach((scene) => {
      scene.add(new THREE.AmbientLight(0xffffff, 1.4));
      const dir = new THREE.DirectionalLight(0xffffff, 1.6);
      dir.position.set(0.3, 0.6, 1);
      scene.add(dir);
    });
    this.occluder = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 24),
      new THREE.MeshBasicMaterial({ colorWrite: false }),
    );
    this.occluder.renderOrder = -1;
    this.glassesScene.add(this.head);
  }

  setSize(w: number, h: number, pixelRatio: number) {
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(w, h, false);
    this.camera.right = w;
    this.camera.bottom = -h;
    this.camera.updateProjectionMatrix();
  }

  setItems(glasses?: AppliedItem, earrings?: AppliedItem) {
    const gk = glasses ? `${glasses.productId}:${glasses.shadeHex}` : "";
    if (gk !== this.glassesKey) {
      this.head.clear();
      this.glasses = null;
      if (glasses) {
        this.glasses = buildGlasses(glasses.style, glasses.shadeHex);
        this.occluder.scale.set(0.47, 0.6, 0.55);
        this.occluder.position.set(0, -0.05, -0.62);
        this.head.add(this.occluder, this.glasses);
      }
      this.glassesKey = gk;
    }
    const ek = earrings ? `${earrings.productId}:${earrings.shadeHex}` : "";
    if (ek !== this.earringKey) {
      this.earrings.forEach((e) => this.earringScene.remove(e));
      this.earrings = earrings ? [earringMesh(earrings.style, earrings.shadeHex), earringMesh(earrings.style, earrings.shadeHex)] : [];
      this.earrings.forEach((e) => this.earringScene.add(e));
      this.earringKey = ek;
    }
  }

  /** @param pts landmarks in canvas pixel space; @param matrix MediaPipe transformation matrix */
  render(pts: Point[] | null, matrix: ArrayLike<number> | undefined) {
    this.renderer.clear();
    if (!pts) return;
    const world = (p: Point) => new THREE.Vector3(p.x, -p.y, -(p.z ?? 0));
    const faceW = world(pts[454]).distanceTo(world(pts[234]));
    const rot = new THREE.Quaternion();
    if (matrix && matrix.length >= 16) {
      const m = new THREE.Matrix4().fromArray(Array.from(matrix));
      const pos = new THREE.Vector3();
      const scl = new THREE.Vector3();
      m.decompose(pos, rot, scl);
    }
    const smooth = this.smoothInit
      ? this.smoothQ.clone().slerp(rot, AccessoryRenderer.SMOOTH)
      : rot.clone();
    this.smoothQ.copy(smooth);
    this.smoothInit = true;

    if (this.glasses) {
      const anchor = world(pts[168]);
      this.head.position.copy(anchor);
      this.head.quaternion.copy(smooth);
      this.head.scale.setScalar(faceW);
      this.head.translateZ(0.05 * faceW);
      this.renderer.render(this.glassesScene, this.camera);
    }

    if (this.earrings.length) {
      const yaw = new THREE.Euler().setFromQuaternion(smooth, "YXZ").y;
      [[132, -1], [361, 1]].forEach(([idx, side], i) => {
        const e = this.earrings[i];
        const offset = new THREE.Vector3(side * 0.035, -0.035, -0.05).applyQuaternion(smooth).multiplyScalar(faceW);
        e.position.copy(world(pts[idx])).add(offset);
        e.scale.setScalar(faceW);
        e.rotation.set(0, yaw, 0);
        // Hide the earring on the side turned away from the camera.
        e.visible = side * yaw < 0.45;
      });
      this.renderer.render(this.earringScene, this.camera);
    }
  }

  dispose() {
    this.renderer.dispose();
  }
}
