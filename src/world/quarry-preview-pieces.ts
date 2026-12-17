import type { PlatformBody } from '../game/movement';
export interface QuarryPreviewPiece { image: string; width: number; height: number; from: { x: number; y: number }; to: { x: number; y: number }; seconds: number; pause: number }
export interface QuarryPreviewManifest { version: number; scope: string; platforms: Record<string, QuarryPreviewPiece> }
export interface QuarryPreviewAssets { manifest: QuarryPreviewManifest; images: Record<string, HTMLImageElement> }
export function quarryPreviewPieces(): Record<string, QuarryPreviewPiece> {
  return {
    'quarry-b-upper-dock': { image: 'dock-60.png', width: 60, height: 12,
      from: { x: 664, y: 420 }, to: { x: 664, y: 420 }, seconds: 1, pause: 0 },
    'quarry-lift-b': { image: 'carriage-96.png', width: 96, height: 17,
      from: { x: 724, y: 420 }, to: { x: 724, y: 700 }, seconds: 4, pause: 1.5 },
  };
}
export function validateQuarryPreviewPieces(value: unknown): asserts value is QuarryPreviewManifest {
  const data = value as QuarryPreviewManifest, expected = quarryPreviewPieces();
  if (!data || data.version !== 1 || data.scope !== 'lift-b-and-upper-dock' || !data.platforms || Object.keys(data.platforms).length !== Object.keys(expected).length) throw new Error('Invalid Quarry preview coverage');
  for (const [id, piece] of Object.entries(expected)) {
    const p = data.platforms[id];
    if (!p || p.image !== piece.image || p.width !== piece.width || p.height !== piece.height || p.from?.x !== piece.from.x || p.from.y !== piece.from.y || p.to?.x !== piece.to.x || p.to.y !== piece.to.y || p.seconds !== piece.seconds || p.pause !== piece.pause) throw new Error(`Invalid Quarry preview piece: ${id}`);
  }
}
/** Required resources; fresh loading after ordinary Retry never reuses failed promises. */
export async function loadQuarryPreviewPieces(base: string): Promise<QuarryPreviewAssets> {
  const response = await fetch(`${base}representative-v1/manifest.json`);
  if (!response.ok) throw new Error('Could not load Quarry preview metadata');
  const manifest: unknown = await response.json(); validateQuarryPreviewPieces(manifest);
  const files = new Map(Object.values(manifest.platforms).map(p => [p.image, p]));
  const loaded = new Map(await Promise.all([...files].map(async ([file, piece]) => {
    const image = new Image();
    await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error(`Could not load Quarry preview image: ${file}`)); image.src = `${base}representative-v1/${file}`; });
    if (image.naturalWidth !== piece.width || image.naturalHeight !== piece.height) throw new Error(`Invalid Quarry preview image dimensions: ${file}`);
    return [file, image] as const;
  })));
  return { manifest, images: Object.fromEntries(Object.entries(manifest.platforms).map(([id, p]) => [id, loaded.get(p.image)!])) };
}
export function drawQuarryPreviewPiece(ctx: CanvasRenderingContext2D, kit: QuarryPreviewAssets, body: PlatformBody, offset: { x: number; y: number }): boolean {
  const expected = quarryPreviewPieces()[body.id]; if (!expected) return false;
  const p = kit.manifest.platforms[body.id], image = kit.images[body.id];
  if (!p || !image || p.width !== body.width || p.width !== expected.width || p.height !== expected.height || body.x !== expected.from.x || body.y < expected.from.y || body.y > expected.to.y) throw new Error(`Missing or misaligned Quarry preview piece: ${body.id}`);
  ctx.drawImage(image, body.x - offset.x, body.y - offset.y); return true;
}
