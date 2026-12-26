import { drawKitButton, type InterfaceKit } from '../art/interface-kit';
import { drawIcon, drawKey, UI_FONT, type InterfaceIcon } from '../art/interface-text';
import type { InputSource } from '../core/input';
import type { MenuTarget } from './overworld';

export function drawMenuChoice(ctx: CanvasRenderingContext2D, ui: InterfaceKit | undefined,
  button: Pick<MenuTarget, 'x' | 'y' | 'width' | 'height' | 'label' | 'selected'>, source?: InputSource, icon?: InterfaceIcon, alignLeft = false): void {
  drawKitButton(ctx, ui, button);
  const { x, y, width, height, label, selected } = button;
  const center = y + height / 2;
  const keyWidth = !source || !selected || source === 'touch' ? 0 : source === 'controller' ? 16 : 36;
  ctx.fillStyle = selected ? '#10252c' : '#e9f2df';
  ctx.font = UI_FONT;
  const start = alignLeft ? x + 10 : Math.round(x + (width - keyWidth - (icon ? 13 : 0) - ctx.measureText(label).width) / 2);
  if (icon) drawIcon(ctx, icon, start + 4, center);
  ctx.textAlign = 'left';
  ctx.fillText(label, start + (icon ? 13 : 0), center + 5);
  if (keyWidth) drawKey(ctx, source === 'controller' ? 'face' : 'SPACE', x + width - keyWidth - 5, center, keyWidth);
}

/** Left/right cycle in tab order. Up/down go to the closest button in the next row. */
export function moveChoice(targets: readonly Pick<MenuTarget, 'x' | 'y' | 'width'>[], selected: number,
  horizontal: number, vertical: number): number {
  if (horizontal) return (selected + horizontal + targets.length) % targets.length;
  const rows = [...new Set(targets.map(target => target.y))].sort((a, b) => a - b);
  const current = targets[selected];
  const y = rows[(rows.indexOf(current.y) + vertical + rows.length) % rows.length];
  let best = selected, distance = Infinity;
  targets.forEach((target, index) => {
    const delta = Math.abs(target.x + target.width / 2 - current.x - current.width / 2);
    if (target.y === y && delta < distance) { best = index; distance = delta; }
  });
  return best;
}
