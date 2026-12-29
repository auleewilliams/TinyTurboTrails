import { loadImage } from './henry';
import { LEVELS } from '../world/levels';

export type StickerAssets = Readonly<Record<string, HTMLImageElement>>;

export async function loadStickers(): Promise<StickerAssets> {
  const base = `${import.meta.env.BASE_URL}assets/spelling/`;
  const stickers = await Promise.all(LEVELS.map(async ({ id }) => {
    const image = await loadImage(`${base}${id}-sticker.png`);
    if (image.naturalWidth !== 56 || image.naturalHeight !== 56) throw new Error(`Invalid sticker dimensions for ${id}`);
    return [id, image] as const;
  }));
  return Object.fromEntries(stickers);
}

/** Tint just the existing sticker's alpha mask, preserving the surrounding paper or plaque. */
export function drawSticker(ctx: CanvasRenderingContext2D, image: HTMLImageElement | undefined,
  x: number, y: number, size: number, silhouette?: string): void {
  if (!image) return;
  ctx.save();
  if (silhouette) ctx.globalCompositeOperation = 'destination-out';
  ctx.drawImage(image, x, y, size, size);
  if (silhouette) {
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = silhouette;
    ctx.fillRect(x, y, size, size);
  }
  ctx.restore();
}
