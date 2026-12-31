// World coordinates are relative to the square in which the bonsai is drawn.
// The camera looks down the Z axis. Anything below the root plane stays fixed.
export type Point = { x: number; y: number };
export type Shoot = Point & { z: number; color: string };
export const rootHeight = (art: string, stage: number) => {
  const original = stage === 6 || stage === 10 || stage === 12;
  if (art === "sakura") return original ? 0.636 : 0.65;
  if (original) return 0.64;
  return art === "arce" ? 0.753 : 0.719;
};

export function isFoliage(form: string, r: number, g: number, b: number) {
  switch (form) {
    case "arce":
      return r > g * 1.39 && r > b * 1.15 && r > 65;
    case "ginkgo":
      return r > b * 1.6 && g > b * 1.35 && r > 134 && g > 88;
    case "sprig":
    case "pino":
      return g > b * 1.24 && g > r * 0.84 && g > 49;
    default:
      return r > 132 && b > g * 0.84 && b > r * 0.48;
  }
}

export function sampleShoots(
  pixels: Uint8ClampedArray,
  side: number,
  root: number,
  form: string,
) {
  const shoots: Shoot[] = [];
  for (let y = 0; y < Math.floor(root * side); y++) {
    for (let x = 0; x < side; x++) {
      const i = (y * side + x) * 4;
      if (pixels[i + 3] < 110) continue;
      const r = pixels[i],
        g = pixels[i + 1],
        b = pixels[i + 2];
      if (!isFoliage(form, r, g, b)) continue;
      const z =
        0.016 +
        (0.034 * (r + g + b)) / 765 +
        0.009 * Math.cos(x * 0.4 + y * 0.49);
      shoots.push({
        x: (x + 0.5) / side,
        y: (y + 0.5) / side,
        z,
        color: "rgb(" + r + "," + g + "," + b + ")",
      });
    }
  }
  return shoots;
}

// Select separated attachment points from the real foliage of each specimen.
// Farthest-point sampling keeps both long and short boughs represented.
export function crownTips(points: Shoot[], max: number) {
  if (!points.length) return [];
  const tips = [points[0]];
  const distances = new Float32Array(points.length).fill(1);
  while (tips.length < max) {
    const tip = tips[tips.length - 1];
    let best = -1,
      largest = 0.026 ** 2;
    for (let i = 0; i < points.length; i++) {
      const d = (points[i].x - tip.x) ** 2 + (points[i].y - tip.y) ** 2;
      distances[i] = Math.min(d, distances[i]);
      if (distances[i] > largest) {
        largest = distances[i];
        best = i;
      }
    }
    if (best < 0) break;
    tips.push(points[best]);
  }
  return tips;
}

class Spring {
  angle = 0;
  velocity = 0;
  advance(target: number, frequency: number, dt: number) {
    this.velocity +=
      ((target - this.angle) * frequency * frequency -
        1.35 * frequency * this.velocity) *
      dt;
    this.angle += this.velocity * dt;
  }
}

class Bough {
  readonly bend = new Spring();
  readonly twist = new Spring();
  readonly phase: number;
  readonly pivot: Point;
  // First two rows of the 3D joint rotation, minus the identity.
  xx = 0;
  xy = 0;
  xz = 0;
  yx = 0;
  yy = 0;
  yz = 0;
  constructor(tip: Shoot, root: number) {
    this.pivot = {
      x: tip.x + (0.5 - tip.x) * 0.69,
      y: tip.y + (root - tip.y) * 0.52,
    };
    this.phase = tip.x * 4.1 + tip.y * 3.4 + tip.z * 21;
  }
  step(t: number, pressure: number, flex: number, dt: number) {
    const flutter =
      Math.sin(t * 3.23 - this.phase) + 0.41 * Math.sin(t * 5.57 + this.phase);
    this.bend.advance(
      flex * (pressure * 0.042 + flutter * 0.016),
      7.2 + this.phase * 0.32,
      dt,
    );
    this.twist.advance(
      flex * (pressure * 0.11 + 0.062 * Math.cos(t * 3.41 - this.phase)),
      10.3,
      dt,
    );
    const c = Math.cos(this.bend.angle),
      s = Math.sin(this.bend.angle);
    const u = Math.cos(this.twist.angle),
      v = Math.sin(this.twist.angle);
    this.xx = c * u - 1;
    this.xy = -s;
    this.xz = c * v;
    this.yx = s * u;
    this.yy = c - 1;
    this.yz = s * v;
  }
}
export type Binding = Point & {
  z: number;
  stem: number;
  weight: number;
  first: number;
  second: number;
  blend: number;
};

export class WindRig {
  readonly root: number;
  readonly height: number;
  readonly tips: Shoot[];
  readonly flex: number;
  readonly joints: Bough[];
  private readonly trunk = new Spring();
  private readonly tilt = new Spring();
  private time = 0;
  private impulse = 0;
  private sine = 0;
  private lift = 0;
  pressure = 0;
  constructor(art: string, stage: number, mini: boolean, shoots: Shoot[]) {
    this.root = rootHeight(art, stage);
    this.height = Math.max(
      0.06,
      this.root - shoots.reduce((v, p) => Math.min(v, p.y), this.root),
    );
    this.tips = crownTips(shoots, Math.min(18, 4 + stage * 2));
    this.joints = this.tips.map((tip) => new Bough(tip, this.root));
    const species =
      art === "pino"
        ? 0.72
        : art === "sakura"
          ? 1.06
          : art === "ginkgo"
            ? 0.9
            : 1;
    this.flex =
      species * (mini ? 1.36 : 1) * (1 + 0.65 * Math.exp(-stage * 0.5));
  }
  gust() {
    this.impulse = 1;
  }
  advance(delta: number) {
    // Substep so the damped joints are stable on low-power displays and after a pause.
    const steps = Math.max(1, Math.ceil(delta * 90)),
      dt = delta / steps;
    for (let j = 0; j < steps; j++) {
      this.time += dt;
      const t = this.time;
      this.impulse *= Math.exp(-dt * 1.65);
      this.pressure =
        0.65 * Math.sin(1.53 * t + 0.6) +
        0.31 * Math.sin(2.34 * t - 0.45) +
        0.18 * Math.sin(3.86 * t + 2) +
        this.impulse * 1.9;
      this.trunk.advance(this.pressure, 4.6, dt);
      this.tilt.advance(this.pressure, 6.4, dt);
      for (const joint of this.joints)
        joint.step(t, this.pressure, this.flex, dt);
    }
    this.sine = Math.sin(this.trunk.angle * 0.025 * this.flex);
    this.lift = 1 - Math.sqrt(1 - this.sine * this.sine);
  }
  bind(x: number, y: number, z = 0): Binding {
    const h = Math.min(1, Math.max(0, (this.root - y) / this.height));
    let first = 0,
      second = 0,
      a = Infinity,
      b = Infinity;
    for (let i = 0; i < this.tips.length && h > 0; i++) {
      const tip = this.tips[i];
      const d = (x - tip.x) ** 2 + (y - tip.y) ** 2;
      if (d < a) {
        b = a;
        second = first;
        a = d;
        first = i;
      } else if (d < b) {
        b = d;
        second = i;
      }
    }
    const reach = Math.min(1, h * 3.2);
    const weight = reach * reach * (3 - 2 * reach) * Math.exp(-a / 0.02);
    const blend = Number.isFinite(b) ? (0.003 + a) / (0.006 + a + b) : 0;
    return { x, y, z, stem: h * h, weight, first, second, blend };
  }
  // Apply trunk flexion, then the two nearest branch rotations. Orthographic
  // projection preserves the base and lets forward-facing shoots move in depth.
  project(p: Binding, out: Point) {
    out.x = p.x + this.sine * this.height * p.stem;
    out.y = p.y + this.lift * this.height * p.stem;
    if (!p.weight) return out;
    for (let i = 0; i < 2; i++) {
      const joint = this.joints[i ? p.second : p.first];
      const dx = p.x - joint.pivot.x,
        dy = p.y - joint.pivot.y;
      const w = p.weight * (i ? p.blend : 1 - p.blend);
      out.x += w * (joint.xx * dx + joint.xy * dy + joint.xz * p.z);
      out.y += w * (joint.yx * dx + joint.yy * dy + joint.yz * p.z);
    }
    return out;
  }
  get tipWind() {
    return this.tilt.angle * this.flex;
  }
}
