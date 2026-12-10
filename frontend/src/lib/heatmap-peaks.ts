/* Finds the strongest "hot" points of a Grad-CAM heatmap image, in the browser.
   Works on whatever the backend returns (base64 PNG or a static URL); no contract change.
   These are attention peaks, not lesion labels: the §5 contract has no lesion coordinates. */

export type Peak = { x: number; y: number; strength: number }; // x, y in 0..1 of the image; strength 0..1 of the max
export type PeakResult = { peaks: Peak[]; aspect: number };

const cache = new Map<string, Promise<PeakResult>>();

export function findPeaks(src: string, max = 4): Promise<PeakResult> {
  const key = src.length > 256 ? `${src.length}:${src.slice(0, 64)}:${src.slice(-64)}` : src;
  let p = cache.get(key);
  if (!p) {
    p = compute(src, max).catch(() => ({ peaks: [], aspect: 1.5 }));
    cache.set(key, p);
  }
  return p;
}

async function compute(src: string, max: number): Promise<PeakResult> {
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  await img.decode();
  const W = 96;
  const H = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * W));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { peaks: [], aspect: img.naturalWidth / img.naturalHeight };
  ctx.drawImage(img, 0, 0, W, H);
  const d = ctx.getImageData(0, 0, W, H).data;

  // "Heat": opaque and red, not yellow/green (jet colormap hot end).
  const heat = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const r = d[i * 4] / 255, g = d[i * 4 + 1] / 255, a = d[i * 4 + 3] / 255;
    heat[i] = a * r * (1 - g / 2);
  }
  // 3x3 box smoothing so single noisy pixels don't win.
  const s = new Float32Array(W * H);
  let top = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let sum = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          sum += heat[yy * W + xx]; n++;
        }
      s[y * W + x] = sum / n;
      top = Math.max(top, sum / n);
    }
  if (top < 0.2) return { peaks: [], aspect: img.naturalWidth / img.naturalHeight };

  // Local maxima above 45% of the strongest, then keep them well apart.
  const R = 5, floor = top * 0.45;
  const cand: { x: number; y: number; v: number }[] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const v = s[y * W + x];
      if (v < floor) continue;
      let isMax = true;
      for (let dy = -R; dy <= R && isMax; dy++)
        for (let dx = -R; dx <= R; dx++) {
          const xx = x + dx, yy = y + dy;
          if ((dx || dy) && xx >= 0 && yy >= 0 && xx < W && yy < H && s[yy * W + xx] > v) { isMax = false; break; }
        }
      if (isMax) cand.push({ x, y, v });
    }
  cand.sort((a, b) => b.v - a.v);
  const chosen: typeof cand = [];
  for (const c of cand) {
    if (chosen.every((o) => Math.hypot(o.x - c.x, o.y - c.y) >= W * 0.12)) chosen.push(c);
    if (chosen.length === max) break;
  }
  return {
    aspect: img.naturalWidth / img.naturalHeight,
    peaks: chosen.map((c) => ({ x: (c.x + 0.5) / W, y: (c.y + 0.5) / H, strength: c.v / top })),
  };
}

/** Position (in % of a 3:2 box) of a point on an object-contain image with the given aspect. */
export function inContainBox(p: { x: number; y: number }, aspect: number, box = 1.5) {
  if (aspect >= box) {
    const h = box / aspect;
    return { left: p.x * 100, top: ((1 - h) / 2 + p.y * h) * 100 };
  }
  const w = aspect / box;
  return { left: ((1 - w) / 2 + p.x * w) * 100, top: p.y * 100 };
}
