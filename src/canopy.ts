import type { Binding, WindRig, Shoot, Point } from "./wind.ts";

// The photographed bark and foliage form the material of a skinned canopy.
// Share the joint coordinates with the outer twigs and falling leaves.
export function canopy(
  el: HTMLCanvasElement,
  image: HTMLImageElement,
  rig: WindRig,
  mini: boolean,
) {
  const gl = el.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  if (!gl) return;
  const program = gl.createProgram(),
    texture = gl.createTexture(),
    vertices = gl.createBuffer(),
    indices = gl.createBuffer();
  const dispose = () => {
    gl.deleteBuffer(vertices);
    gl.deleteBuffer(indices);
    gl.deleteTexture(texture);
    gl.deleteProgram(program);
  };
  if (!program || !texture || !vertices || !indices) {
    dispose();
    return;
  }
  function add(type: number, source: string) {
    if (!gl || !program) return false;
    const shader = gl.createShader(type);
    if (!shader) return false;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    const compiled = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
    if (compiled) gl.attachShader(program, shader);
    gl.deleteShader(shader);
    return compiled;
  }
  if (
    !add(
      gl.VERTEX_SHADER,
      `#version 300 es
 layout(location=0) in vec4 vertex;
 out vec2 uv;
 void main(){
   uv=vertex.zw;
   gl_Position=vec4((vertex.xy-.5)*vec2(2.,-2.)/1.12,0.,1.);
 }`,
    ) ||
    !add(
      gl.FRAGMENT_SHADER,
      `#version 300 es
 precision mediump float;
 uniform sampler2D surface;
 in vec2 uv;
 out vec4 pixel;
 void main(){pixel=texture(surface,uv);}`,
    )
  ) {
    dispose();
    return;
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    dispose();
    return;
  }
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const n = mini ? 36 : 56;
  const mesh: Binding[] = [],
    triangles: number[] = [];
  const data = new Float32Array((n + 1) ** 2 * 4);
  for (let row = 0; row <= n; row++) {
    // Denser sampling around the living part, especially for the smallest shoots.
    const lower = Math.floor(n * 0.82);
    const v =
      row <= lower
        ? (rig.root * row) / lower
        : rig.root + ((1 - rig.root) * (row - lower)) / (n - lower);
    for (let col = 0; col <= n; col++) {
      const u = col / n,
        i = mesh.length;
      const point = rig.bind(u, v);
      const a = rig.tips[point.first],
        b = rig.tips[point.second];
      if (a && b) point.z = (a.z + (b.z - a.z) * point.blend) * point.weight;
      mesh.push(point);
      data[i * 4 + 2] = u;
      data[i * 4 + 3] = v;
      if (col && row)
        triangles.push(i - n - 2, i - n - 1, i, i - n - 2, i, i - 1);
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint16Array(triangles),
    gl.STATIC_DRAW,
  );
  const xy = { x: 0, y: 0 };
  return {
    dispose,
    draw(w: number) {
      if (gl.isContextLost()) return false;
      const side = Math.round(w * 1.12);
      if (el.width !== side || el.height !== side) {
        el.width = el.height = side;
      }
      for (let i = 0; i < mesh.length; i++) {
        rig.project(mesh[i], xy);
        data[4 * i] = xy.x;
        data[4 * i + 1] = xy.y;
      }
      gl.viewport(0, 0, side, side);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
      gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0);
      return true;
    },
  };
}

// Small terminal shoots use the same wind even when WebGL is unavailable.
// Each leaf pivots at its petiole. The projection of its rolling blade and
// its two differently lit facets change as the normal turns toward the light.
export function twigs(
  rig: WindRig,
  art: string,
  stage: number,
  mini: boolean,
  points: Shoot[],
  shape: Path2D,
) {
  const count = Math.min(points.length, mini ? 18 : 44, stage * 4 + 4);
  const nodes = Array.from({ length: count }, (_, i) => {
    const p = rig.tips[i] ?? points[(i * 137) % points.length];
    const phase = i * 2.39996;
    const angle =
      Math.atan2(p.y - rig.root, p.x - 0.5) + 0.55 * Math.sin(phase);
    const len = (stage < 3 ? 0.022 : 0.028) * (0.78 + 0.22 * Math.cos(phase));
    return { base: rig.bind(p.x, p.y, p.z), p, phase, angle, len };
  });
  const stem: Point = { x: 0, y: 0 };
  return (
    ctx: CanvasRenderingContext2D,
    w: number,
    t: number,
    skinned: boolean,
  ) => {
    ctx.save();
    ctx.scale(w, w);
    for (const { base, p, phase, angle, len } of nodes) {
      const start = skinned ? rig.project(base, stem) : base;
      const turn =
        angle + rig.tipWind * 0.32 + 0.17 * Math.sin(t * 3.4 + phase);
      const endX = start.x + Math.cos(turn) * len,
        endY = start.y + Math.sin(turn) * len;
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.quadraticCurveTo(
        start.x + Math.cos(angle) * len * 0.6,
        start.y + Math.sin(angle) * len * 0.6,
        endX,
        endY,
      );
      ctx.lineWidth = 0.0023;
      ctx.strokeStyle = stage < 3 ? "#747239" : "#715344";
      ctx.stroke();
      const blades = art === "pino" ? 5 : art === "sakura" ? 3 : 2;
      for (let j = 0; j < blades; j++) {
        const roll =
          0.86 * Math.sin(t * 4.2 + phase + j * 1.2) + rig.tipWind * 0.44;
        const size =
          (mini ? 0.00125 : 0.00104) * (1 + 0.16 * Math.sin(phase + j));
        const opening = (j / (blades - 1) - 0.5) * (art === "pino" ? 1 : 1.62);
        ctx.save();
        ctx.translate(endX, endY);
        ctx.rotate(turn + Math.PI / 2 + opening + roll * 0.24);
        ctx.scale(size * (0.21 + 0.79 * Math.abs(Math.cos(roll))), size);
        ctx.translate(0, -5);
        ctx.fillStyle = p.color;
        ctx.fill(shape);
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.lineTo(art === "pino" ? 1.2 : 4, 0);
        ctx.lineTo(0, -7);
        ctx.closePath();
        ctx.fillStyle = roll > 0 ? "rgba(255,240,196,.22)" : "rgba(45,15,8,.2)";
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  };
}
