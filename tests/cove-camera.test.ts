import { expect, it } from 'vitest';
import { DEFAULT_MOVEMENT, surfaceY } from '../src/game/movement';
import { Camera } from '../src/world/camera';
import { SANDY_COVE } from '../src/world/sandy-cove';

it('shows the snorkels below the HUD before a running jump from either side', () => {
  const level = SANDY_COVE;
  const patrols = level.entities.filter(e => e.kind === 'slime');
  for (const direction of [1, -1]) {
    const camera = Camera.forLevel(level);
    const start = direction === 1 ? level.start : level.retrace!;
    camera.update(start.x, start.y - DEFAULT_MOVEMENT.height);
    for (const slime of direction === 1 ? patrols : [...patrols].reverse()) {
      const approach = slime.x - direction * 130;
      camera.update(approach, surfaceY(level, approach) - DEFAULT_MOVEMENT.height);
      const { x, y } = camera.position;
      // Leave the full sprite width on screen and the snorkel clear of notices.
      expect(slime.patrol!.minX - x).toBeGreaterThan(24);
      expect(slime.patrol!.maxX - x).toBeLessThan(426 - 24);
      expect(slime.y - y - 24).toBeGreaterThan(60);
    }
  }
});
