import type { InputSource } from '../core/input';

// At these sizes Jersey 10 has a 10 or 20 pixel cap height and integral advances.
export const UI_FONT = '19px "Jersey 10"';
export const TITLE_FONT = '38px "Jersey 10"';
export const KEY_FONT = '8px Silkscreen';

/** Odd-width labels need a half-pixel centre to put the first pixel on the grid. */
export function drawCenteredText(ctx: CanvasRenderingContext2D, text: string, center: number, baseline: number, outline = false): void {
  ctx.textAlign = 'center';
  const half = ctx.measureText(text).width / 2;
  const x = Math.round(center - half) + half;
  const y = Math.round(baseline);
  if (outline) ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}

export async function loadInterfaceFonts(): Promise<void> {
  await Promise.all([UI_FONT, KEY_FONT].map(async font => {
    const faces = await document.fonts.load(font);
    if (!faces.length) throw new Error(`Missing interface font ${font}`);
  }));
}

// Small symbols are drawn on the same grid as the lettering. No platform emoji or symbol fonts.
const ICONS = {
  play: ['1000000', '1110000', '1111100', '1111111', '1111100', '1110000', '1000000'],
  clock: ['0011100', '0001000', '0111110', '1001001', '1001001', '1000101', '1000001', '0111110'],
  flag: ['1111100', '1111111', '1111100', '1000000', '1000000', '1000000', '1000000'],
  up: ['0001000', '0011100', '0111110', '1111111'],
  down: ['1111111', '0111110', '0011100', '0001000'],
  restart: ['0011110', '0100001', '1000000', '1000111', '1000011', '0100101', '0011000'],
  settings: ['000111000', '010111010', '111111111', '111000111', '111000111', '111000111', '111111111', '010111010', '000111000'],
  map: ['00010000', '11111100', '11111111', '11111100', '00010000', '00010000', '00111000'],
  check: ['000000011', '000000111', '000001110', '110011100', '111111000', '011110000', '001100000'],
  left: ['0010000', '0110000', '1111111', '0110000', '0010000'],
  right: ['0000100', '0000110', '1111111', '0000110', '0000100'],
  face: ['00011000', '00011000', '00000000', '11000011', '11000011', '00000000', '00011000', '00011000'],
  pause: ['11011', '11011', '11011', '11011', '11011', '11011', '11011'],
} as const;
export type InterfaceIcon = keyof typeof ICONS;

/** Centre an icon in the current ink. */
export function drawIcon(ctx: CanvasRenderingContext2D, name: InterfaceIcon, x: number, y: number): void {
  const rows = ICONS[name];
  const left = Math.round(x - rows[0].length / 2), top = Math.round(y - rows.length / 2);
  rows.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) if (row[dx] === '1') ctx.fillRect(left + dx, top + dy, 1, 1);
  });
}

export function drawKey(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, width: number): void {
  ctx.save();
  ctx.fillStyle = '#10252c'; ctx.fillRect(x, y - 6, width, 12);
  ctx.fillStyle = '#fffdef'; ctx.fillRect(x + 1, y - 5, width - 2, 10);
  ctx.fillStyle = '#10252c';
  const center = Math.round(x + width / 2);
  if (label === 'left' || label === 'right' || label === 'up' || label === 'face' || label === 'pause') drawIcon(ctx, label, center, y);
  else {
    ctx.font = KEY_FONT;
    drawCenteredText(ctx, label, center, y + 3);
  }
  ctx.restore();
}

export function drawControls(ctx: CanvasRenderingContext2D, source: InputSource, y: number): void {
  ctx.save();
  ctx.fillStyle = '#e9f2df'; ctx.font = UI_FONT; ctx.textAlign = 'left';
  drawKey(ctx, 'left', 104, y, 15); drawKey(ctx, 'right', 120, y, 15);
  ctx.fillText('Run', 139, y + 5);
  if (source === 'touch') {
    ctx.fillText('Hold Jump', 177, y + 5);
    drawKey(ctx, 'pause', 256, y, 15);
  } else {
    if (source === 'controller') drawKey(ctx, 'face', 183, y, 16);
    else drawKey(ctx, 'SPACE', 170, y, 36);
    ctx.fillText('Jump', source === 'controller' ? 204 : 210, y + 5);
    if (source === 'controller') drawKey(ctx, 'START', 246, y, 34);
    else drawKey(ctx, 'ESC', 251, y, 24);
  }
  ctx.fillText('Pause', 282, y + 5);
  ctx.restore();
}
