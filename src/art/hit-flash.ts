/** One cached alpha-clipped tint per atlas. Canvas compositing works in WebKit too,
 * unlike CanvasRenderingContext2D.filter. No per-frame offscreen allocation. */
const flashes = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
const ghosts = new WeakMap<HTMLImageElement, HTMLCanvasElement>();

export function hitFlashAtlas(atlas: HTMLImageElement): CanvasImageSource {
  return tintedAtlas(atlas, flashes, '#fff1a899');
}

export function ghostAtlas(atlas: HTMLImageElement): CanvasImageSource {
  return tintedAtlas(atlas, ghosts, '#797bfc7d', '#f0ffff');
}

function tintedAtlas(atlas: HTMLImageElement, cache: WeakMap<HTMLImageElement, HTMLCanvasElement>,
  tint: string, outline?: string): CanvasImageSource {
  if (typeof document === 'undefined') return atlas;
  const cached = cache.get(atlas);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = atlas.naturalWidth;
  canvas.height = atlas.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return atlas;
  if (outline) {
    for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(atlas, x, y);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = outline;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.drawImage(atlas, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  cache.set(atlas, canvas);
  return canvas;
}
