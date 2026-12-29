import { drawKey } from '../art/interface-text';
import { drawFacingSprite } from '../art/sprite';
import type { InputSource } from '../core/input';
import type { Facing } from './movement';

// Stop centres and the bends in the illustrated road between them.
export const MAP_POINTS = [[40, 151], [107, 112], [175, 145], [245, 110], [319, 105], [379, 151]] as const;
type Point = readonly [number, number];
const bends: Point[][] = [
  [[51, 153], [62, 153], [70, 151], [76, 148], [80, 143], [81, 138], [79, 131], [81, 125], [85, 119], [91, 115], [99, 113]],
  [[116, 114], [122, 116], [127, 120], [129, 125], [130, 133], [133, 137], [138, 141], [146, 144], [155, 145]],
  [[191, 146], [201, 145], [207, 143], [213, 140], [217, 135], [218, 127], [220, 122], [224, 118], [229, 115], [237, 113]],
  [[253, 114], [263, 119], [270, 121], [278, 121], [284, 119], [289, 115], [293, 110], [298, 107], [304, 105]],
  [[328, 107], [335, 110], [339, 114], [340, 119], [338, 124], [333, 129], [331, 133], [331, 136], [334, 140], [340, 143], [348, 146], [356, 150], [364, 151]],
];

// Sample by distance so tight bends have the same speed and dot spacing as straight stretches.
const route = bends.map((turns, index) => {
  const points = [MAP_POINTS[index], ...turns, MAP_POINTS[index + 1]];
  const distances = [0];
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i], [lastX, lastY] = points[i - 1];
    distances.push(distances[i - 1] + Math.hypot(x - lastX, y - lastY));
  }
  return (fraction: number): Point => {
    const distance = fraction * distances.at(-1)!;
    let i = 1;
    while (i < distances.length - 1 && distances[i] < distance) i++;
    const t = (distance - distances[i - 1]) / (distances[i] - distances[i - 1]);
    const [x, y] = points[i - 1], [nextX, nextY] = points[i];
    return [Math.round(x + (nextX - x) * t), Math.round(y + (nextY - y) * t)];
  };
});
const dots = route.flatMap((sample, index) => {
  const count = [13, 12, 12, 11, 13][index];
  return Array.from({ length: count - 3 }, (_, k) => sample((k + 2) / count));
});

/** A new selection starts from wherever the bus has reached, even mid-bend. */
export class MapBus {
  facing: Facing = 1;
  private origin: number;
  private target: number;
  private elapsed = 0;
  position: number;

  constructor(stop: number) {
    this.origin = this.target = this.position = stop;
  }

  advance(selected: number, seconds: number, reducedMotion: boolean): void {
    if (selected !== this.target) {
      this.origin = this.position;
      this.target = selected;
      this.facing = selected < this.position ? -1 : 1;
      this.elapsed = 0;
    }
    if (this.position === selected) return;
    this.elapsed += seconds;
    const duration = 0.22 + 0.165 * Math.abs(selected - this.origin);
    const t = this.elapsed / duration;
    this.position = reducedMotion || t >= 1 ? selected : this.origin + (selected - this.origin) * t * t * (3 - 2 * t);
  }
}

const miniature = { x: 0, y: 111, width: 54, height: 30 };

export function drawBusRoute(ctx: CanvasRenderingContext2D, image: HTMLImageElement | undefined,
  marker: MapBus, selected: number, source: InputSource): void {
  ctx.fillStyle = '#745031';
  for (const [x, y] of dots) ctx.fillRect(x - 1, y - 1, 3, 3);
  ctx.fillStyle = '#fff7ad';
  for (const [x, y] of dots) ctx.fillRect(x, y, 1, 1);

  const section = Math.min(route.length - 1, Math.floor(marker.position));
  const [x, y] = route[section](marker.position - section);
  if (image) {
    for (const [sx, sy] of MAP_POINTS) {
      if (Math.abs(sx - x) < 32 && Math.abs(sy - y) < 25) continue;
      ctx.drawImage(image, 55, 109, 15, 32, sx - 7, sy - 30, 15, 32);
    }
    drawFacingSprite(ctx, image, miniature, x - 27, y - 26, 54, 30, marker.facing);
  }

  const [stopX, stopY] = MAP_POINTS[selected];
  ctx.fillStyle = '#112f32';
  for (let n = 0; n < 8; n++) ctx.fillRect(stopX - 7 + n, stopY - 39 + n, 15 - 2 * n, 1);
  ctx.fillStyle = '#ffcf54';
  for (let n = 0; n < 5; n++) ctx.fillRect(stopX - 4 + n, stopY - 38 + n, 9 - 2 * n, 1);
  ctx.fillStyle = '#fff5be';
  ctx.fillRect(stopX - 4, stopY - 38, 9, 1);
  if (source === 'touch' || marker.position !== selected) return;
  if (selected > 0) drawKey(ctx, 'left', x - 27, y - 35, 15);
  if (selected < MAP_POINTS.length - 1) drawKey(ctx, 'right', x + 12, y - 35, 15);
}
