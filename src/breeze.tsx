import { useEffect, useRef, type RefObject } from "react";

import {
  WindRig,
  rootHeight,
  sampleShoots,
  type Point,
  type Shoot,
} from "./wind";
import { canopy, twigs } from "./canopy";
// Each particle is drawn in the local coordinates of a leaf, around its petiole.
const forms: Record<string, [string, string, string, string]> = {
  arce: [
    "M0 6L-2 3L-8 3L-6 1L-10 -3L-4 -2L-5 -8L-1 -5L0 -12L2 -5L6 -8L4 -2L10 -3L6 1L8 3L2 3Z",
    "M0 9V-9M0 4L-4 -5M0 4L4 -5M0 4L-7 -1M0 4L7 -1",
    "#ff9b6c",
    "#ce223c",
  ],
  sprig: [
    "M0 7Q-10 -2 1 -11Q10 0 0 7Z",
    "M0 9V-8M0 1L3 -3M0 -1L-3 -5",
    "#d4e086",
    "#81983d",
  ],
  sakura: [
    "M0 7C-4 5 -9 -2 -5 -7Q-2 -10 0 -6Q3 -10 5 -7C8 -3 5 4 0 7Z",
    "M0 6Q-2 1 -1 -3M0 6Q1 2 3 -3",
    "#fff4f6",
    "#ff96bb",
  ],
  pino: [
    "M0 7Q-7 -1 -6 -11Q-4 -3 0 4Q0 -5 4 -13Q2 -2 1 7Z",
    "M0 7L1 10",
    "#d3dc83",
    "#90aa5c",
  ],
  ginkgo: [
    "M0 6C-1 1 -8 -1 -10 -6Q-8 -10 -5 -9Q-3 -11 -1 -10L0 -5L2 -10Q5 -11 7 -8Q10 -8 11 -5C8 0 2 1 0 6Z",
    "M1 10L0 5M0 5L-6 -7M0 5L5 -7M0 5V-3",
    "#ffe784",
    "#e88b12",
  ],
};

type Leaf = Point & {
  vx: number;
  vy: number;
  age: number;
  phase: number;
  spin: number;
  size: number;
  depth: number;
};

// Sample the upper part of this exact sprite once on load. The surrounding
// transparent padding changes substantially between a sprout and a mature tree.
function crown(
  image: HTMLImageElement,
  art: string,
  stage: number,
  form: string,
) {
  const sample = document.createElement("canvas");
  const side = 80;
  sample.width = sample.height = side;
  const ctx = sample.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  ctx.drawImage(image, 0, 0, side, side);
  const pixels = ctx.getImageData(0, 0, side, side).data;
  return sampleShoots(pixels, side, rootHeight(art, stage), form);
}

export function Breeze({
  image,
  art,
  stage,
  mini,
  gust,
}: {
  image: RefObject<HTMLImageElement | null>;
  art: string;
  stage: number;
  mini: boolean;
  gust: number;
}) {
  const surface = useRef<HTMLCanvasElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stir = useRef<() => void>(() => {});
  useEffect(() => {
    const el = canvas.current,
      img = image.current;
    const layer = surface.current;
    if (!el || !img || !layer) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const form = art === "sakura" && stage < 3 ? "sprig" : art;
    const [outline, veins, light, dark] = forms[form];
    const shape = new Path2D(outline),
      lines = new Path2D(veins);
    const tone = ctx.createLinearGradient(-6, -3, 6, 3);
    tone.addColorStop(0, light);
    tone.addColorStop(0.5, dark);
    tone.addColorStop(1, light);
    const leaves: Leaf[] = [];
    let rig: WindRig | undefined;
    let branches: ReturnType<typeof twigs> | undefined,
      model: ReturnType<typeof canopy>;
    let disposed = false;
    let points: Shoot[] = [],
      t = 0,
      last = 0,
      next = 0.35,
      raf = 0,
      visible = false,
      wind = 0;
    const random = (a: number, b: number) => a + Math.random() * (b - a);
    const spawn = (burst = false) => {
      const point = points[Math.floor(Math.random() * points.length)];
      if (!point || leaves.length >= (mini ? 4 : 12)) return;
      const direction = point.x < 0.5 ? -1 : 1;
      leaves.push({
        ...(model && rig
          ? rig.project(rig.bind(point.x, point.y, point.z), { x: 0, y: 0 })
          : point),
        vx: direction * random(0.035, burst ? 0.24 : 0.12),
        vy: burst ? random(-0.17, 0.01) : 0.008,
        age: 0,
        phase: random(0, 6.28),
        spin: random(-1.4, 1.4),
        size: random(0.82, 1.17) * (mini ? 1.55 : 1),
        depth: random(0.72, 1.16),
      });
    };
    stir.current = () => {
      rig?.gust();
      wind = random(0.07, 0.14);
      for (let j = 0; j < Math.min(7, 3 + stage); j++) spawn(true);
    };
    const resize = () => {
      const size = Math.min(
        840,
        Math.round(el.clientWidth * Math.min(2, window.devicePixelRatio || 1)),
      );
      if (size && el.width !== size) {
        el.width = el.height = size;
      }
    };
    function draw(ms: number) {
      raf = requestAnimationFrame(draw);
      if (ms - last < (mini ? 41 : 31)) return;
      const dt = last ? Math.min(0.065, (ms - last) / 1000) : 0;
      last = ms;
      t += dt;
      wind *= Math.exp(-dt * 1.8);
      const w = el!.width;
      ctx!.clearRect(0, 0, w, w);
      if (rig && branches) {
        rig.advance(dt);
        const live = model?.draw(w) ?? false;
        if (live !== layer!.classList.contains("live"))
          layer!.classList.toggle("live", live);
        branches(ctx!, w, t, live);
      }
      if (t >= next) {
        spawn();
        next = t + random(1.1, 2.5) * (mini ? 1.35 : 1) * (1.3 - stage * 0.043);
      }
      // Gravity is opposed by drag. A tumbling blade alternately catches and
      // releases the crosswind, so the fall is faster when seen edge-on.
      for (let i = leaves.length - 1; i >= 0; i--) {
        const a = leaves[i];
        a.age += dt;
        const angle = a.phase + 3.1 * a.age;
        const tilt = Math.sin(angle),
          flutter = Math.cos(angle * 1.48);
        const breeze = 0.051 * (rig?.pressure ?? 0) + wind;
        const vx =
          breeze + 0.104 * tilt + 0.025 * Math.sin(a.phase * 0.8 + 5 * t);
        a.vx += (vx - a.vx) * dt * 3.6;
        a.vy +=
          (0.49 -
            (art === "pino" ? 2.4 : 3.6 + 1.7 * Math.abs(flutter)) * a.vy) *
          dt;
        a.x += a.vx * dt;
        a.y += a.vy * dt * a.depth;
        if (a.y >= 0.966 || a.x < -0.04 || a.x > 1.04 || a.age > 10) {
          leaves.splice(i, 1);
          continue;
        }
        ctx!.save();
        ctx!.globalAlpha = Math.max(
          0,
          Math.min(1, a.age * 5, (0.966 - a.y) * 10, 10 - a.age),
        );
        ctx!.translate(a.x * w, a.y * w);
        ctx!.rotate(a.phase + a.spin * a.age + 0.8 * tilt);
        const unit = w * 0.0023 * a.size * a.depth;
        ctx!.scale(unit * (0.16 + 0.84 * Math.abs(flutter)), unit);
        ctx!.fillStyle = tone;
        ctx!.fill(shape);
        ctx!.strokeStyle = light;
        ctx!.lineWidth = 0.76;
        ctx!.stroke(lines);
        ctx!.restore();
      }
    }
    const sync = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (!disposed && visible && !document.hidden && points.length)
        raf = requestAnimationFrame(draw);
    };
    const ready = () => {
      if (!img.naturalWidth) return;
      points = crown(img, art, stage, form);
      if (!points.length) return;
      rig = new WindRig(art, stage, mini, points);
      branches = twigs(rig, form, stage, mini, points, shape);
      model?.dispose();
      try {
        model = canopy(layer, img, rig, mini);
      } catch {
        model = undefined;
      }

      resize();
      sync();
    };
    const lost = (e: Event) => {
      e.preventDefault();
      layer.classList.remove("live");
      model = undefined;
    };
    layer.addEventListener("webglcontextlost", lost);
    layer.addEventListener("webglcontextrestored", ready);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(el);
    const size = new ResizeObserver(resize);
    size.observe(el);
    document.addEventListener("visibilitychange", sync);
    img.addEventListener("load", ready);
    if (img.complete) ready();
    return () => {
      cancelAnimationFrame(raf);
      disposed = true;
      layer.removeEventListener("webglcontextlost", lost);
      layer.removeEventListener("webglcontextrestored", ready);
      model?.dispose();
      layer.classList.remove("live");
      observer.disconnect();
      size.disconnect();
      img.removeEventListener("load", ready);
      document.removeEventListener("visibilitychange", sync);
      stir.current = () => {};
    };
  }, [art, stage, image, mini]);
  useEffect(() => {
    if (gust > 0) stir.current();
  }, [gust]);
  return (
    <>
      <canvas className="livingCrown" aria-hidden="true" ref={surface} />
      <canvas
        width={320}
        height={320}
        aria-hidden="true"
        className="leafFall"
        ref={canvas}
      />
    </>
  );
}
