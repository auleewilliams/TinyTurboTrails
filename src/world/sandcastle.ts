import type { HenryAssets } from '../art/henry';
import { drawCenteredText, drawIcon, drawKey, UI_FONT } from '../art/interface-text';
import { drawKitButton, type InterfaceKit } from '../art/interface-kit';
import type { InputSource } from '../core/input';
import type { Rect } from '../game/adventure-scene';
import { CASTLE_PIECES, RISE_SECONDS, SCOOP_SECONDS, WALL_SPOTS, type CastleBuilder, type Sandcastle } from '../game/castle-builder';
import { drawMenuHenry } from '../game/title-screen';
import type { WorldAssets } from './assets';
import { drawStationBackground } from './station';

export const PALETTE = CASTLE_PIECES.map(({ name }, i) => ({
  label: name, x: 296 + i % 2 * 63, y: 38 + Math.floor(i / 2) * 54, width: 60, height: 50,
}));

/** The planted spade, the scoop in Henry's hand and the castle share one sheet. */
function spade(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, x: number, y: number, angle: number): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angle);
  ctx.drawImage(sheet, 74, 0, 16, 32, -8, -12, 16, 32);
  ctx.restore();
}

/** A reflection fixed to the grip. Even at its shortest the cross stays lit. */
function glint(ctx: CanvasRenderingContext2D, x: number, y: number, seconds: number): void {
  const ray = Math.round(6 + 2 * Math.cos(seconds * 7));
  ctx.save();
  ctx.fillStyle = '#a14413';
  ctx.fillRect(x - ray, y - 1, ray * 2 + 1, 3);
  ctx.fillRect(x - 1, y - ray, 3, ray * 2 + 1);
  ctx.fillStyle = '#ffbf25';
  ctx.fillRect(x - 3, y - 1, 7, 3);
  ctx.fillRect(x - 1, y - 3, 3, 7);
  ctx.fillRect(x - 2, y - 2, 5, 5);
  ctx.fillStyle = '#ffffef';
  ctx.fillRect(x - ray, y, ray * 2 + 1, 1);
  ctx.fillRect(x, y - ray, 1, ray * 2 + 1);
  ctx.fillRect(x - 1, y - 1, 3, 3);
  ctx.restore();
}

function drawScoop(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement,
  x: number, feet: number, age: number): void {
  const t = age / SCOOP_SECONDS;
  const dip = Math.sin(Math.PI * t);
  spade(ctx, sheet, x + 13 + 3 * dip, feet - 24 + 4 * dip + 7 * t * t, -0.45 + 0.4 * dip - t * t);
  if (t < 0.5) return;
  // A few grains follow the blade up out of the mound.
  const lift = (t - 0.5) * 2;
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const px = Math.round(x + 21 + lift * (i * 4 + 4));
    const py = Math.round(feet - 4 - 14 * lift - (i % 3) * Math.sin(lift * Math.PI) * 5);
    ctx.fillStyle = '#aa511d';
    ctx.fillRect(px, py, 3, 3);
    ctx.fillStyle = '#ffda75';
    ctx.fillRect(px, py, 2, 2);
  }
  ctx.restore();
}

const WALL_HEIGHT = 32;
const ZOOM = 2.5;
const FEET = 193;

function drawPiece(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, piece: number, rect: Rect): void {
  ctx.drawImage(sheet, piece * 48, 0, 42, [46, 38, 40, 46, 46, 46][piece], rect.x, rect.y, rect.width, rect.height);
}

/** The activity and beach share the same supports, decorations and drawing order. */
function pieceRect(castle: Sandcastle, piece: number, spot: number): Rect {
  const x = Math.round((WALL_SPOTS[spot] - WALL_SPOTS[1]) / ZOOM);
  const roof = -WALL_HEIGHT - (castle.at(spot, 'tower') ? 15 : 0);
  switch (CASTLE_PIECES[piece].kind) {
    case 'tower': return { x: x - 9, y: -WALL_HEIGHT - 15, width: 18, height: 19 };
    case 'shell': return { x: x - 6, y: roof + 6, width: 12, height: 11 };
    case 'flag': return { x: x - 2, y: roof - 15, width: 15, height: 17 };
  }
}

function drawDesign(ctx: CanvasRenderingContext2D, wall: HTMLImageElement, pieces: HTMLImageElement | undefined,
  castle: Sandcastle, rise = 1): void {
  // Slide the original masonry out of the sand. Leave the shell space above the arch blank.
  ctx.save();
  ctx.beginPath();
  ctx.rect(-36, -WALL_HEIGHT, 72, WALL_HEIGHT);
  ctx.clip();
  ctx.translate(0, Math.round(22 * (1 - rise) ** 2));
  ctx.drawImage(wall, 0, 0, 72, 36, -36, -WALL_HEIGHT, 72, WALL_HEIGHT);
  ctx.drawImage(wall, 24, 8, 6, 10, -5, -WALL_HEIGHT + 7, 11, 9);
  ctx.restore();
  if (!pieces) return;
  for (const kind of ['tower', 'shell', 'flag']) {
    for (const { piece, spot } of castle.parts) {
      if (CASTLE_PIECES[piece].kind === kind) drawPiece(ctx, pieces, piece, pieceRect(castle, piece, spot));
    }
  }
}

export function drawSandcastle(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement,
  x: number, y: number, design?: Sandcastle | 'headland', pieces?: HTMLImageElement, seconds = 0): void {
  x = Math.round(x);
  y = Math.round(y);
  if (x < -50 || x > 476) return;
  if (design === 'headland') {
    ctx.drawImage(sheet, 0, 0, 72, 36, x - 36, y - 36, 72, 36);
    ctx.drawImage(sheet, 92, 0, 20, 24, x + 17, y - 58, 20, 24);
  } else if (design) {
    ctx.save();
    ctx.translate(x, y);
    drawDesign(ctx, sheet, pieces, design);
    ctx.restore();
  } else {
    spade(ctx, sheet, x - 8, y - 24, -0.32);
    ctx.drawImage(sheet, 0, 38, 64, 17, x - 32, y - 17, 64, 17);
    glint(ctx, x - 7, y - 35, seconds);
  }
}

function preview(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, visit: CastleBuilder): void {
  const { spot, piece, castle } = visit;
  WALL_SPOTS.forEach((_, index) => {
    const r = pieceRect(castle, piece, index);
    const current = index === spot;
    if (!current && castle.at(index, CASTLE_PIECES[piece].kind)) return;
    if (current && visit.placed) return;
    if (current) {
      ctx.save();
      ctx.globalAlpha = 0.75;
      drawPiece(ctx, sheet, piece, r);
      ctx.restore();
    }
    // Leave the masonry and already-placed pieces visible between the four corners.
    ctx.beginPath();
    for (const dx of [-1, 1]) {
      for (const dy of [-1, 1]) {
        const x = dx < 0 ? r.x : r.x + r.width, y = dy < 0 ? r.y : r.y + r.height;
        ctx.moveTo(x - dx * 4, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y - dy * 4);
      }
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#142337';
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = current ? '#fffde0' : '#ffce3b';
    ctx.stroke();
  });
}

export function drawCastleBuilder(ctx: CanvasRenderingContext2D, world: WorldAssets, henry: HenryAssets,
  visit: CastleBuilder, ui: InterfaceKit | undefined, reduced: boolean): void {
  const wall = world.sandcastle!, pieces = world.castlePieces!;
  drawStationBackground(ctx, world);
  const kit = world.coveTerrain!;
  const lip = kit.manifest.pieces['sand-lip'], fill = kit.manifest.pieces['sand-fill'];
  for (let x = 0; x < 426; x += 64) {
    ctx.drawImage(kit.image, fill.x, fill.y, fill.width, fill.height, x, FEET + 4, 64, 64);
    ctx.drawImage(kit.image, lip.x, lip.y, lip.width, lip.height, x, FEET, 64, 16);
  }
  drawMenuHenry(ctx, henry, 38, FEET, reduced ? 0 : visit.age, false, 1);
  if (!reduced && visit.age < SCOOP_SECONDS) {
    drawScoop(ctx, wall, 38, FEET, visit.age);
    ctx.drawImage(wall, 0, 38, 64, 17, 58, FEET - 34, 128, 34);
  } else {
    ctx.save();
    ctx.translate(WALL_SPOTS[1], FEET);
    ctx.scale(ZOOM, ZOOM);
    drawDesign(ctx, wall, pieces, visit.castle, reduced ? 1 : Math.min(1, (visit.age - SCOOP_SECONDS) / RISE_SECONDS));
    if (!visit.busy) preview(ctx, pieces, visit);
    ctx.restore();
    if (!visit.busy && visit.spot < 0) {
      drawPiece(ctx, pieces, visit.piece, { x: visit.x - 20, y: 75, width: 40, height: 42 });
      ctx.fillStyle = '#142337';
      drawIcon(ctx, visit.x < WALL_SPOTS[0] ? 'right' : 'left', visit.x, 125);
    }
  }
  PALETTE.forEach((button, i) => {
    drawKitButton(ctx, ui, { ...button, selected: i === visit.piece });
    drawPiece(ctx, pieces, i, { x: button.x + 13, y: button.y + 7, width: 34, height: 36 });
  });
}

/** One tap target spans both the illustrated button above Henry and the pile below. */
export function sandcastleTarget(pile: { x: number; y: number; castle?: Sandcastle }, camera: { x: number; y: number }, source: InputSource): Rect {
  const width = (source === 'controller' ? 136 : source === 'touch' ? 86 : 104) + (pile.castle ? 24 : 0);
  const height = pile.castle ? 102 : 84;
  return { x: Math.round(pile.x - camera.x) - width / 2, y: Math.round(pile.y - camera.y) - height, width, height };
}

export function drawBuildPrompt(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, ui: InterfaceKit | undefined,
  target: Rect, source: InputSource, built: boolean): void {
  const { x, y, width } = target;
  ctx.save();
  drawKitButton(ctx, ui, { ...target, height: 30 }, { fill: '#17333b', selectedFill: '#ffda75' });
  ctx.drawImage(sheet, 0, 0, 72, 36, x + width - 36, y + 10, 28, 14);
  ctx.drawImage(sheet, 92, 0, 20, 24, x + width - 15, y + 3, 7, 9);
  if (source !== 'touch') {
    if (source === 'controller') drawKey(ctx, 'D-UP', x + 10, y + 15, 38);
    else drawKey(ctx, 'E', x + 8, y + 15, 16);
  }
  ctx.fillStyle = '#fff9bb';
  ctx.font = UI_FONT;
  drawCenteredText(ctx, built ? 'Decorate' : 'Build', x + width - (built ? 70 : 58), y + 19);
  ctx.fillStyle = '#10252c';
  for (let i = 0; i < 5; i++) ctx.fillRect(x + width / 2 - 5 + i, y + 30 + i, 10 - 2 * i, 1);
  ctx.restore();
}
