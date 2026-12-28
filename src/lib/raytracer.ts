export type Vec3 = [number, number, number];

export interface RayLight {
  p: Vec3;
  c: { r: number; g: number; b: number };
}

export interface RayTri {
  p: [Vec3, Vec3, Vec3];
  n: Vec3;
  c: { r: number; g: number; b: number };
}

export interface RayScene {
  lights: RayLight[];
  tris: RayTri[];
}

export const DEMO_RAYTRACE_SCENE_TEXT = [
  "light 2 2 2  100 0 0",
  "light -2 2 2  0 200 0",
  "light 2 -2 2  0 0 100",
  "tri -10 -3 10  10 -3 10  -10 -3 -10  1 1 1",
  "tri 0 0 1  1 0 1  0 1 1  1 1 1",
].join("\n");

const vAdd = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vSub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vScale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
const vDot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vCross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const vLen = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);
const vNorm = (a: Vec3): Vec3 => {
  const l = vLen(a);
  if (l < 1e-8) return [0, 0, 1];
  return [a[0] / l, a[1] / l, a[2] / l];
};
const clamp255 = (n: number): number => Math.max(0, Math.min(255, Math.round(n)));

export function parseRaySceneLines(lines: string[]): RayScene {
  const lights: RayLight[] = [];
  const tris: RayTri[] = [];

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const tokens = trimmed.split(/\s+/);
    const cmd = tokens[0].toLowerCase();

    if (cmd === "light" && tokens.length >= 7) {
      const nums = tokens.slice(1, 7).map(Number);
      if (nums.every(Number.isFinite)) {
        lights.push({
          p: [nums[0], nums[1], nums[2]],
          c: { r: nums[3], g: nums[4], b: nums[5] },
        });
      }
    } else if (cmd === "tri" && tokens.length >= 13) {
      const nums = tokens.slice(1, 13).map(Number);
      if (nums.every(Number.isFinite)) {
        const p1: Vec3 = [nums[0], nums[1], nums[2]];
        const p2: Vec3 = [nums[3], nums[4], nums[5]];
        const p3: Vec3 = [nums[6], nums[7], nums[8]];
        const n = vNorm(vCross(vSub(p2, p1), vSub(p3, p1)));
        tris.push({
          p: [p1, p2, p3],
          n,
          c: { r: nums[9], g: nums[10], b: nums[11] },
        });
      }
    }
  }

  return { lights, tris };
}

function intersectTriangle(
  org: Vec3,
  dir: Vec3,
  tri: RayTri
): { dist: number; u: number; v: number } | null {
  const edge1 = vSub(tri.p[1], tri.p[0]);
  const edge2 = vSub(tri.p[2], tri.p[0]);
  const pvec = vCross(dir, edge2);
  const det = vDot(edge1, pvec);
  if (det > -1e-5 && det < 1e-5) return null;

  const invDet = 1 / det;
  const tvec = vSub(org, tri.p[0]);
  const u = vDot(tvec, pvec) * invDet;
  if (u < 0 || u > 1) return null;

  const qvec = vCross(tvec, edge1);
  const v = vDot(dir, qvec) * invDet;
  if (v < 0 || u + v > 1) return null;

  // Proper Möller–Trumbore distance along ray
  const dist = vDot(edge2, qvec) * invDet;
  if (dist <= 1e-4) return null;

  return { dist, u, v };
}

function findClosest(org: Vec3, dir: Vec3, tris: RayTri[]) {
  let best: { dist: number; u: number; v: number; tri: RayTri } | null = null;
  for (const tri of tris) {
    const hit = intersectTriangle(org, dir, tri);
    if (hit && (!best || hit.dist < best.dist)) {
      best = { ...hit, tri };
    }
  }
  return best;
}

function traceRay(
  org: Vec3,
  dir: Vec3,
  lights: RayLight[],
  tris: RayTri[],
  depth: number,
  maxDepth: number
): [number, number, number] | null {
  if (depth > maxDepth) return [0, 0, 0];
  const hit = findClosest(org, dir, tris);
  if (!hit) return null;

  let r = hit.tri.c.r * 18;
  let g = hit.tri.c.g * 18;
  let b = hit.tri.c.b * 18;

  const p = vAdd(
    hit.tri.p[0],
    vAdd(
      vScale(vSub(hit.tri.p[1], hit.tri.p[0]), hit.u),
      vScale(vSub(hit.tri.p[2], hit.tri.p[0]), hit.v)
    )
  );
  const normal = hit.tri.n;

  for (const light of lights) {
    const toLight = vSub(light.p, p);
    const lightDist = Math.max(vLen(toLight), 1e-4);
    const lDir = vScale(toLight, 1 / lightDist);

    const shadowOrigin = vAdd(p, vScale(normal, vDot(normal, lDir) >= 0 ? 1e-3 : -1e-3));
    const shadow = findClosest(shadowOrigin, lDir, tris);
    if (!shadow || shadow.dist > lightDist) {
      const diff = Math.abs(vDot(normal, lDir));
      const reflectL = vSub(vScale(normal, 2 * vDot(normal, lDir)), lDir);
      const spec = Math.pow(Math.max(0, vDot(reflectL, vScale(dir, -1))), 8);
      const atten = (diff * 0.72 + spec * 0.45) / Math.max(lightDist * 0.35, 1);

      r += light.c.r * hit.tri.c.r * atten;
      g += light.c.g * hit.tri.c.g * atten;
      b += light.c.b * hit.tri.c.b * atten;
    }
  }

  // Subtle mirror reflection
  const reflDir = vNorm(vSub(dir, vScale(normal, 2 * vDot(normal, dir))));
  const reflOrigin = vAdd(p, vScale(normal, vDot(normal, reflDir) >= 0 ? 1e-3 : -1e-3));
  const reflColor = traceRay(reflOrigin, reflDir, lights, tris, depth + 1, maxDepth);
  if (reflColor) {
    r = r * 0.75 + reflColor[0] * 0.25;
    g = g * 0.75 + reflColor[1] * 0.25;
    b = b * 0.75 + reflColor[2] * 0.25;
  }

  return [r, g, b];
}

export interface RenderedRayPixel {
  x: number;
  y: number;
  r: number;
  g: number;
  b: number;
}

export function renderRayScene(
  scene: RayScene,
  width: number,
  height: number,
  maxDepth = 2
): { width: number; height: number; pixels: Uint8ClampedArray; hitCount: number } {
  const safeW = Math.max(8, Math.min(240, Math.round(width)));
  const safeH = Math.max(8, Math.min(180, Math.round(height)));
  const pixels = new Uint8ClampedArray(safeW * safeH * 4);
  const cameraPos: Vec3 = [0, 0, -2.2];
  let hitCount = 0;

  for (let y = 0; y < safeH; y++) {
    for (let x = 0; x < safeW; x++) {
      const u = (x + 0.5) / safeW;
      const v = (y + 0.5) / safeH;
      const aspect = safeW / safeH;
      const dir = vNorm([(2 * u - 1) * aspect, 1 - 2 * v, 1.4]);
      const col = traceRay(cameraPos, dir, scene.lights, scene.tris, 0, maxDepth);
      const offset = (y * safeW + x) * 4;
      if (col) {
        hitCount++;
        pixels[offset] = clamp255(col[0]);
        pixels[offset + 1] = clamp255(col[1]);
        pixels[offset + 2] = clamp255(col[2]);
        pixels[offset + 3] = 255;
      } else {
        // Dark transparent space background
        pixels[offset] = 8;
        pixels[offset + 1] = 10;
        pixels[offset + 2] = 18;
        pixels[offset + 3] = 255;
      }
    }
  }

  return { width: safeW, height: safeH, pixels, hitCount };
}

export function pixelsToAssVectorLines(
  rendered: { width: number; height: number; pixels: Uint8ClampedArray },
  playResX: number,
  playResY: number,
  startSec = 0,
  endSec = 5,
  maxLines = 900
): Array<{ x: number; y: number; hexBgr: string; blockW: number; blockH: number; start: number; end: number }> {
  const stepX = Math.max(1, Math.ceil(Math.sqrt((rendered.width * rendered.height) / Math.max(100, maxLines))));
  const out: Array<{ x: number; y: number; hexBgr: string; blockW: number; blockH: number; start: number; end: number }> = [];
  const scaleX = playResX / rendered.width;
  const scaleY = playResY / rendered.height;

  for (let y = 0; y < rendered.height; y += stepX) {
    for (let x = 0; x < rendered.width; x += stepX) {
      const idx = (y * rendered.width + x) * 4;
      const r = rendered.pixels[idx];
      const g = rendered.pixels[idx + 1];
      const b = rendered.pixels[idx + 2];
      // Skip near-background pixels to keep ASS output compact
      if (r <= 10 && g <= 12 && b <= 20) continue;
      const hex = (n: number) => n.toString(16).padStart(2, "0").toUpperCase();
      // ASS color order is BBGGRR
      const hexBgr = `${hex(b)}${hex(g)}${hex(r)}`;
      out.push({
        x: Math.round(x * scaleX),
        y: Math.round(y * scaleY),
        hexBgr,
        blockW: Math.max(1, Math.ceil(stepX * scaleX)),
        blockH: Math.max(1, Math.ceil(stepX * scaleY)),
        start: startSec,
        end: endSec,
      });
      if (out.length >= maxLines) return out;
    }
  }
  return out;
}
