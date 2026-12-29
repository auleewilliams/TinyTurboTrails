import { drawKitButton, type InterfaceKit } from '../art/interface-kit';
import { drawCenteredText, drawIcon, drawKey, UI_FONT } from '../art/interface-text';
import type { InputSource } from '../core/input';
import type { Rect } from '../game/adventure-scene';
import { CastleBuilder } from '../game/castle-builder';
import { drawMenuChoice } from '../game/menu-choice';
import type { Station, StationEntrance } from '../game/station';
import type { WorldAssets } from './assets';

export const UNDO = { label: 'Undo', x: 6, y: 4, width: 82, height: 28 };
export const EXIT = { label: 'Exit', x: 6, y: 201, width: 68, height: 33 };
export const CONFIRM = { x: 274, y: 201, width: 146, height: 33 };

export function entranceRect(entrance: StationEntrance, camera: { x: number; y: number }, source: InputSource, height = 88): Rect {
  const width = 30 + 8 * entrance.label.length + (source === 'touch' ? 0 : source === 'controller' ? 43 : 21);
  const x = Math.max(4, Math.min(422 - width, Math.round(entrance.x - camera.x - width / 2)));
  const feet = Math.round(entrance.y - camera.y);
  // Leave room below the clock and above the next girder, even with the D-pad label.
  const y = Math.max(52, feet - height);
  return { x, y, width, height: feet - y };
}

export function drawEntrance(ctx: CanvasRenderingContext2D, ui: InterfaceKit | undefined,
  label: string, rect: Rect, source: InputSource): void {
  const { x, y, width } = rect;
  ctx.save();
  drawKitButton(ctx, ui, { ...rect, height: 26 });
  const key = source === 'controller' ? 38 : source === 'keyboard' ? 16 : 0;
  if (key) drawKey(ctx, source === 'controller' ? 'D-UP' : 'E', x + 9, y + 13, key);
  ctx.fillStyle = '#fff9bb';
  ctx.font = UI_FONT;
  drawCenteredText(ctx, label, x + (width + key) / 2, y + 18);
  drawIcon(ctx, 'down', x + width / 2, y + 28);
  ctx.restore();
}

export function drawStationBackground(ctx: CanvasRenderingContext2D, world: WorldAssets): void {
  ctx.fillStyle = '#597890';
  ctx.fillRect(0, 0, 426, 240);
  if (world.panorama) ctx.drawImage(world.panorama, Math.floor((world.panorama.naturalWidth - 426) / 2), 0, 426, 240, 0, 0, 426, 240);
  else if (world.backdrops) ctx.drawImage(world.backdrops, 0, 0, 426, 240, 0, 0, 426, 240);
  ctx.fillStyle = '#11273d59';
  ctx.fillRect(0, 0, 426, 240);
}

export function drawStationControls(ctx: CanvasRenderingContext2D, ui: InterfaceKit | undefined,
  station: Station, source: InputSource): void {
  ctx.save();
  ctx.font = UI_FONT;
  const width = Math.ceil(ctx.measureText(station.message).width) + 32;
  drawKitButton(ctx, ui, { x: 213 - width / 2, y: 4, width, height: 26 });
  ctx.fillStyle = '#fff9bb';
  drawCenteredText(ctx, station.message, 213, 22);
  if ('showUndo' in station && station.showUndo) drawMenuChoice(ctx, ui, UNDO, undefined, source === 'touch' ? 'restart' : 'down');
  drawMenuChoice(ctx, ui, EXIT, undefined, 'left');
  drawMenuChoice(ctx, ui, { ...CONFIRM, label: station.action, selected: !station.busy }, source);
  const palette = station instanceof CastleBuilder && source !== 'touch';
  if (source !== 'touch') {
    drawKey(ctx, 'left', palette ? 93 : 121, 218, 16);
    drawKey(ctx, 'right', palette ? 110 : 138, 218, 16);
  }
  ctx.fillStyle = '#fffdef';
  ctx.strokeStyle = '#10252c';
  ctx.lineWidth = 3;
  drawCenteredText(ctx, source === 'touch' ? 'Tap or drag' : 'Aim', palette ? 146 : 178, 223, true);
  if (palette) {
    drawKey(ctx, 'up', 183, 218, 16);
    drawCenteredText(ctx, 'Piece', 225, 223, true);
  }
  ctx.restore();
}

/** A light shaft and high-contrast arrow remain visible with sound and motion off. */
export function drawDropGuide(ctx: CanvasRenderingContext2D, x: number, top: number, bottom: number, valid: boolean): void {
  const ink = valid ? '#ffed7a' : '#fffdef';
  ctx.fillStyle = valid ? '#ffda755e' : '#fffdef33';
  ctx.fillRect(x - 8, top, 16, bottom - top);
  for (let y = top + 3; y < bottom - 9; y += 7) {
    ctx.fillStyle = '#142337';
    ctx.fillRect(x - 2, y - 1, 5, 6);
    ctx.fillStyle = ink;
    ctx.fillRect(x - 1, y, 3, 4);
  }
  ctx.fillStyle = '#142337';
  drawIcon(ctx, 'down', x, bottom - 3);
  ctx.fillStyle = ink;
  drawIcon(ctx, 'down', x, bottom - 5);
}
