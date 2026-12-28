import { expect, it } from 'vitest';
import { DEFAULT_MOVEMENT, surfaceY } from '../src/game/movement';
import { HUD_NOTICE_Y } from '../src/game/hud';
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

it('shows the three spring gems from the beach and keeps the castle in view at the top of the bounce', () => {
  const level = SANDY_COVE;
  const spring = level.entities.find(e => e.kind === 'spring')!;
  const castle = level.entities.find(e => e.kind === 'decoration' && e.asset === 'sandcastle')!;
  const arc = level.entities.filter(e => e.kind === 'gem' && e.x > spring.x && e.x < castle.x && e.y < spring.y);
  const camera = Camera.forLevel(level);
  const { height, springVelocity, gravity, maxSpeed } = DEFAULT_MOVEMENT;
  camera.update(spring.x, surfaceY(level, spring.x) - height);
  expect(arc).toHaveLength(3);
  for (const gem of arc) {
    expect(gem.y - 24 - camera.position.y).toBeGreaterThan(HUD_NOTICE_Y + 20);
    expect(gem.x + 16 - camera.position.x).toBeLessThan(426);
  }
  // At first contact, leave the bottom-right corner free for Jump on a landscape tablet.
  camera.update(spring.x - DEFAULT_MOVEMENT.width, spring.y - height);
  expect(castle.x + 37 - camera.position.x).toBeLessThan(426 - 56);
  const riseTime = springVelocity / gravity;
  const apex = spring.y - springVelocity * riseTime / 2 - height;
  camera.update(spring.x + maxSpeed * riseTime, apex);
  expect(apex - camera.position.y - 10).toBeGreaterThan(HUD_NOTICE_Y);
  expect(castle.y - camera.position.y).toBeLessThan(240);
});
