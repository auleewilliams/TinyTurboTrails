import { expect, it } from 'vitest';
import { Camera } from '../src/world/camera';
import { SANDY_COVE } from '../src/world/sandy-cove';

it('projects Cove world support tops into the cached initial preview camera', () => {
  const level = SANDY_COVE;
  const camera = new Camera({ width: 426, height: 240, worldWidth: level.width, worldHeight: level.height,
    vertical: level.verticalCamera || level.progressAxis === 'y', lead: level.cameraLead });
  camera.update(level.start.x, level.start.y - 34);
  // Independently: body top360−34=326; vertical bottom dead-zone104 gives222,
  // below world max offset480−240=240. X60 clamps the left preview offset to0.
  expect(camera.position).toEqual({ x: 0, y: Math.min(480 - 240, 360 - 34 - 104) });
  expect(level.platforms!.map(p => ({ x: p.from.x - camera.position.x, y: p.from.y - camera.position.y, width: p.width })))
    .toEqual([
      { x: 980, y: 75, width: 140 }, { x: 1700, y: 61, width: 100 },
      { x: 2230, y: 63, width: 90 }, { x: 2380, y: 62, width: 90 },
      { x: 2960, y: 50, width: 140 }, { x: 3140, y: 38, width: 160 },
      { x: 3340, y: 50, width: 180 },
    ]);
});
