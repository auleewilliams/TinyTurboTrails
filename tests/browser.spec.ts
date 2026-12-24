import { installTimberKeyboardPilot, runTimberStages, TIMBER_ONLY_E2_ASCENT, TIMBER_ASCENT_RIGHT, TIMBER_DESCENT_ALL, TIMBER_REASCENT } from './timbers-browser-pilot';
import { expect, test, type Page } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { PLAINS_LEVEL } from '../src/world/level';
import { LEVELS } from '../src/world/levels';
import { calculateScore } from '../src/game/scoring';

const VIEWPORT_CASES = [
  { width: 2048, height: 1178 }, { width: 1366, height: 768 },
  { width: 1280, height: 720 }, { width: 1024, height: 768 },
  { width: 2560, height: 1080 }, { width: 852, height: 480 },
  { width: 2040, height: 1080 },
  { width: 426, height: 240 }, { width: 320, height: 240 }, { width: 390, height: 844 },
];

test.describe('tablet touch prototype', () => {
  test.use({ viewport: { width: 1366, height: 1024 } });

  const position = async (page: Page): Promise<{ x: number; y: number }> => {
    const status = await page.locator('#status').textContent();
    const match = status?.match(/X (-?\d+) Y (-?\d+)/);
    if (!match) throw new Error(`Missing debug position: ${status}`);
    return { x: Number(match[1]), y: Number(match[2]) };
  };
  const hold = async (page: Page, name: string): Promise<void> => {
    const bounds = await page.getByRole('button', { name, exact: true }).boundingBox();
    if (!bounds) throw new Error(`Missing control: ${name}`);
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await page.mouse.down();
  };
  const clearCamera = async (page: Page): Promise<void> => {
    const layout = await page.evaluate(() => {
      const game = document.querySelector('canvas')!.getBoundingClientRect();
      const rail = document.querySelector('#touch-rail')!.getBoundingClientRect();
      const main = document.querySelector('main')!;
      const padding = getComputedStyle(main);
      const availableWidth = main.clientWidth - parseFloat(padding.paddingLeft) - parseFloat(padding.paddingRight);
      const availableHeight = main.clientHeight - parseFloat(padding.paddingTop) - parseFloat(padding.paddingBottom);
      const scale = Math.min(availableWidth / 426, availableHeight / 240);
      const targets = Array.from(document.querySelectorAll<HTMLButtonElement>('#touch-controls button, .feedback-controls button:not([hidden])'))
        .filter(button => button.getClientRects().length > 0 && getComputedStyle(button).visibility !== 'hidden');
      const boxes = targets.map(button => button.getBoundingClientRect());
      const separate = (a: DOMRect, b: DOMRect) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
      const left = document.querySelector('[data-touch="left"]')!.getBoundingClientRect();
      const right = document.querySelector('[data-touch="right"]')!.getBoundingClientRect();
      const jump = document.querySelector('[data-touch="jump"]')!.getBoundingClientRect();
      const controlPadding = getComputedStyle(document.querySelector('#touch-controls')!);
      const utilities = targets.filter(button => !button.hasAttribute('data-touch')).map(button => button.getBoundingClientRect());
      const menuButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.trail-menu button'))
        .filter(button => button.getClientRects().length > 0 && getComputedStyle(button).visibility !== 'hidden');
      const bottomCentre = new DOMRect(game.left + game.width / 3, game.top + game.height * 2 / 3, game.width / 3, game.height / 3);
      const hudBand = new DOMRect(game.left, game.top, game.width, game.height * 59 / 240);
      const nearBottom = (box: DOMRect) => Math.abs(game.bottom - box.bottom - parseFloat(controlPadding.paddingBottom)) < .1;
      const playing = document.querySelector('#touch-controls')!.getClientRects().length > 0;
      const paint = targets.filter(button => button.hasAttribute('data-touch')).map(button => {
        const background = getComputedStyle(button, '::before');
        const ancestors: Element[] = [];
        for (let element: Element | null = button; element; element = element.parentElement) ancestors.push(element);
        return {
          held: button.dataset.held === 'true', backgroundOpacity: Number(background.opacity),
          buttonBackground: getComputedStyle(button).backgroundColor,
          image: background.borderImageSource, outline: parseFloat(getComputedStyle(button).outlineWidth),
          glyphsOpaque: [...ancestors, ...button.querySelectorAll('span')].every(element => Number(getComputedStyle(element).opacity) === 1),
        };
      });
      return { aspect: game.width / game.height, maximumWidth: scale * 426, width: game.width,
        anchored: Math.abs(rail.left - game.left) < .1 && Math.abs(rail.top - game.top) < .1
          && Math.abs(rail.width - game.width) < .1 && Math.abs(rail.height - game.height) < .1,
        playing, paint,
        utilitiesAvailable: targets.some(button => button.id === 'touch-toggle')
          && (!playing || targets.some(button => button.id === 'pause')),
        utilitiesClear: utilities.every(box => separate(box, bottomCentre) && (!playing || separate(box, hudBand))),
        corners: !playing || (Math.abs(left.left - game.left - parseFloat(controlPadding.paddingLeft)) < .1
          && left.right <= right.left && right.right < game.left + game.width / 2
          && jump.left > game.left + game.width / 2
          && Math.abs(game.right - jump.right - parseFloat(controlPadding.paddingRight)) < .1
          && [left, right, jump].every(box => nearBottom(box) && box.width >= (innerWidth > 767 ? 80 : 56) && box.height >= (innerWidth > 767 ? 80 : 64))),
        inside: game.left >= 0 && game.right <= innerWidth + .1 && game.top >= 0 && game.bottom <= innerHeight + .1,
        overflow: document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight,
        targets: targets.map((button, index) => {
          const box = boxes[index];
          return box.width >= 44 && box.height >= 44 && box.bottom <= innerHeight
            && box.left >= 0 && box.right <= innerWidth
            && boxes.every((other, otherIndex) => index === otherIndex || separate(box, other))
            && document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) === button;
        }),
        menus: menuButtons.every(button => {
          const box = button.getBoundingClientRect();
          return boxes.every(control => separate(control, box))
            && document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) === button;
        }) };
    });
    expect(layout.aspect).toBeCloseTo(426 / 240, 3);
    expect(layout.width).toBeCloseTo(layout.maximumWidth, 1);
    expect(layout.anchored && layout.corners && layout.inside && layout.menus && layout.utilitiesClear && layout.utilitiesAvailable).toBe(true);
    if (layout.playing) expect(layout.paint).toHaveLength(3);
    for (const paint of layout.paint) {
      expect(paint.glyphsOpaque).toBe(true);
      expect(paint.buttonBackground).toBe('rgba(0, 0, 0, 0)');
      expect(paint.backgroundOpacity).toBeCloseTo(paint.held ? .9 : .58, 2);
      expect(paint.image).toContain(paint.held ? 'button-selected.png' : 'button.png');
      if (paint.held) expect(paint.outline).toBeGreaterThanOrEqual(3);
    }
    expect(layout.overflow).toBe(false);
    expect(layout.targets.every(Boolean)).toBe(true);
  };

  for (const viewport of [{ width: 1366, height: 1024 }, { width: 1024, height: 600 }]) {
    test(`bottom-corner overlay stays on the full vertical-trail camera at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      test.setTimeout(90_000);
      await installTimberKeyboardPilot(page);
      await page.setViewportSize(viewport);
      await openAdventure(page, '/?touch=1&debug=1');
      await clearCamera(page);
      await page.getByRole('button', { name: 'Open stickers', exact: true }).click();
      await expect(page.locator('.trail-menu')).toHaveAttribute('role', 'dialog');
      await clearCamera(page);
      await page.getByRole('button', { name: 'Return to map', exact: true }).click();
      await clearCamera(page);
      await page.getByRole('button', { name: 'TREETOP TIMBERS', exact: true }).click();
      await page.getByRole('button', { name: 'Play TREETOP TIMBERS', exact: true }).click();
      await expect(page.locator('#touch-controls')).toBeVisible();
      await clearCamera(page);
      expect(await runTimberStages(page, TIMBER_ASCENT_RIGHT.slice(0, 5))).toMatchObject({ done: true, error: '' });
      await clearCamera(page);
      expect(await runTimberStages(page, TIMBER_DESCENT_ALL.slice(18))).toMatchObject({ done: true, error: '' });
      await clearCamera(page);
      expect(await runTimberStages(page, TIMBER_REASCENT.slice(0, 5))).toMatchObject({ done: true, error: '' });
      await clearCamera(page);
      await page.locator('#pause').click();
      await clearCamera(page);
      await expect(page.locator('#touch-controls')).toBeHidden();
      await page.getByRole('button', { name: 'Return to Trails', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Keep playing', exact: true })).toBeVisible();
      await clearCamera(page);
    });
  }

  test('tablet controls hold, cancel and clear across pause, focus, resize and mode changes', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await openAdventure(page, '/?touch=1&debug=1');
    await expect(page.locator('#touch-controls')).toBeHidden();
    await page.getByRole('button', { name: 'Play PLAINS', exact: true }).click();
    await expect(page.locator('#touch-controls')).toBeVisible();
    await clearCamera(page);
    const start = await position(page);
    await hold(page, 'Move right');
    await expect.poll(async () => (await position(page)).x).toBeGreaterThan(start.x + 5);
    // Pointer capture retains the action when a thumb drifts off the control.
    await page.mouse.move(500, 900);
    await expect(page.locator('[data-touch="right"]')).toHaveAttribute('data-held', 'true');
    await clearCamera(page);
    await page.mouse.up();
    await page.waitForTimeout(300);
    const standing = await position(page);
    await hold(page, 'Jump');
    await expect.poll(async () => (await position(page)).y).toBeLessThan(standing.y - 5);
    await expect(page.locator('[data-touch="jump"]')).toHaveAttribute('data-held', 'true');
    await clearCamera(page);
    await page.mouse.up();
    await expect.poll(async () => (await position(page)).y).toBe(standing.y);

    await page.locator('[data-touch="right"]').evaluate(button => {
      button.addEventListener('pointerdown', event => {
        (button as HTMLElement).dataset.testPointer = String((event as PointerEvent).pointerId);
      }, { once: true });
    });
    await hold(page, 'Move right');
    await page.locator('[data-touch="right"]').evaluate(button => button.dispatchEvent(new PointerEvent('pointercancel', {
      pointerId: Number((button as HTMLElement).dataset.testPointer), bubbles: true,
    })));
    await expect(page.locator('[data-touch="right"]')).toHaveAttribute('data-held', 'false');
    await page.mouse.up();
    await page.waitForTimeout(300);
    await page.locator('#pause').click();
    await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
    await expect(page.locator('#touch-controls')).toBeHidden();
    await clearCamera(page);
    await page.getByRole('button', { name: 'Resume', exact: true }).click();
    await expect(page.locator('#touch-controls')).toBeVisible();
    const resumed = await position(page);
    await page.waitForTimeout(150);
    expect(await position(page)).toEqual(resumed);

    await hold(page, 'Move right');
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await expect(page.locator('#touch-controls')).toBeHidden();
    await page.mouse.up();
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page.locator('#touch-controls')).toBeVisible();
    await expect(page.locator('[data-touch="right"]')).toHaveAttribute('data-held', 'false');

    await hold(page, 'Move right');
    await page.setViewportSize({ width: 1024, height: 1366 });
    await expect(page.locator('[data-touch="right"]')).toHaveAttribute('data-held', 'false');
    await page.mouse.up();
    await clearCamera(page);
    await page.getByRole('button', { name: 'Touch controls', exact: true }).click();
    await expect(page.locator('#touch-rail')).toBeHidden();
    await page.getByRole('button', { name: 'Touch controls', exact: true }).click();
    await expect(page.locator('#touch-controls')).toBeVisible();
    await page.getByRole('button', { name: 'Touch controls', exact: true }).focus();
    await page.keyboard.press('Space');
    await expect(page.locator('#touch-rail')).toBeHidden();
    await page.keyboard.press('Enter');
    await expect(page.locator('#touch-controls')).toBeVisible();
    await hold(page, 'Move right');
    await page.locator('#pause').evaluate(button => (button as HTMLButtonElement).click());
    await expect(page.locator('#touch-controls')).toBeHidden();
    await expect(page.locator('[data-touch="right"]')).toHaveAttribute('data-held', 'false');
    await page.mouse.up();
    await page.getByRole('button', { name: 'Resume', exact: true }).click();
    await page.keyboard.down('ArrowLeft');
    await expect(page.locator('#status')).toContainText('Escape to pause');
    await page.keyboard.up('ArrowLeft');
    expect(errors).toEqual([]);
  });

  test('touch-capable tablets enable the controls automatically and can tap menus', async ({ browser }, info) => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true });
    const page = await context.newPage();
    try {
      await installTrailPilot(page);
      await openAdventure(page, '/?debug=1');
      await expect(page.locator('#touch-toggle')).toHaveAttribute('aria-pressed', 'true');
      await page.getByRole('button', { name: 'Competitive', exact: true }).tap();
      await expect(page.getByRole('button', { name: 'Casual', exact: true })).toHaveAttribute('aria-pressed', 'false');
      await page.route('**/api/**', route => route.abort());
      await page.getByRole('button', { name: 'Scores', exact: true }).tap();
      await expect(page.getByRole('dialog')).toContainText('Leaderboard unavailable');
      await page.getByRole('button', { name: 'Back', exact: true }).tap();
      await page.getByRole('button', { name: 'SANDY COVE', exact: true }).tap();
      await page.getByRole('button', { name: 'Play SANDY COVE', exact: true }).tap();
      await expect(page.locator('#touch-controls')).toBeVisible();
      await expect(page.locator('#game')).toHaveAttribute('aria-description', /Score 0 · Time /);
      const pile = LEVELS.find(level => level.id === 'cove')!.entities.find(entity => entity.kind === 'sand-pile')!;
      await page.evaluate(x => {
        Object.assign((window as unknown as { trailPilot: object }).trailPilot, { active: true, pauseAt: x });
      }, pile.x);
      const build = page.getByRole('button', { name: 'Build a sandcastle' });
      await expect(build).toBeVisible();
      await clearCamera(page);
      await page.locator('#pause').tap();
      await expect(page.locator('#touch-controls')).toBeHidden();
      await expect(build).toHaveCount(0);
      await page.getByRole('button', { name: 'Sound', exact: true }).tap();
      await page.getByRole('button', { name: 'Resume', exact: true }).tap();
      await expect(page.locator('#touch-controls')).toBeVisible();
      await expect(page.locator('#game')).toBeFocused();
      await build.tap();
      await expect(build).toHaveCount(0);
      await expect(page.locator('#game')).toHaveAccessibleName(/Sandcastle built/);
      await info.attach('tablet-touch-capability', { body: JSON.stringify(await page.evaluate(() => ({ coarse: matchMedia('(any-pointer: coarse)').matches, touchPoints: navigator.maxTouchPoints }))), contentType: 'application/json' });
    } finally { await context.close(); }
  });

  test('two native touch contacts can run and jump together', async ({ browser, browserName }) => {
    test.skip(browserName !== 'chromium', 'Native multi-contact injection uses Chromium CDP; other engines cover pointer input and tap menus separately.');
    const context = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true });
    const page = await context.newPage();
    try {
      await openAdventure(page, '/?debug=1');
      await page.getByRole('button', { name: 'Play PLAINS', exact: true }).tap();
      await expect(page.locator('#touch-controls')).toBeVisible();
      const start = await position(page);
      const right = (await page.locator('[data-touch="right"]').boundingBox())!;
      const jump = (await page.locator('[data-touch="jump"]').boundingBox())!;
      const session = await context.newCDPSession(page);
      const a = { id: 1, x: right.x + right.width / 2, y: right.y + right.height / 2 };
      const b = { id: 2, x: jump.x + jump.width / 2, y: jump.y + jump.height / 2 };
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] });
      await expect(page.locator('[data-touch="right"]')).toHaveAttribute('data-held', 'true');
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a, b] });
      await expect(page.locator('[data-touch="jump"]')).toHaveAttribute('data-held', 'true');
      await expect.poll(async () => (await position(page)).x).toBeGreaterThan(start.x + 5);
      await expect.poll(async () => (await position(page)).y).toBeLessThan(start.y - 5);
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [b] });
      await expect(page.locator('[data-touch="jump"]')).toHaveAttribute('data-held', 'false');
      await expect(page.locator('[data-touch="right"]')).toHaveAttribute('data-held', 'true');
      await session.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
      await expect(page.locator('[data-touch="right"]')).toHaveAttribute('data-held', 'false');
    } finally { await context.close(); }
  });
});

async function expectClearViewport(page: Page): Promise<void> {
  const geometry = await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
    const game = canvas.getBoundingClientRect();
    const controls = document.querySelector('.feedback-controls')!.getBoundingClientRect();
    const main = document.querySelector('main')!;
    const targets = Array.from(document.querySelectorAll<HTMLButtonElement>('.trail-menu button')).map(button => {
      const bounds = button.getBoundingClientRect();
      return { inside: bounds.left >= game.left - 0.1 && bounds.top >= game.top - 0.1
        && bounds.right <= game.right + 0.1 && bounds.bottom <= game.bottom + 0.1,
      clickable: document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2) === button };
    });
    return { width: game.width, height: game.height, left: game.left, top: game.top,
      right: game.right, bottom: game.bottom, viewportWidth: main.clientWidth, viewportHeight: main.clientHeight,
      clear: controls.left >= game.right || controls.top >= game.bottom,
      fullFit: Math.abs(game.width - main.clientWidth) < 0.1 || Math.abs(game.height - main.clientHeight) < 0.1,
      railFit: Math.abs(game.height + controls.height + 8 - main.clientHeight) < 0.1,
      sideFit: Math.abs(game.width + controls.width + 16 - main.clientWidth) < 0.1,
      overflow: document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight,
      logicalWidth: canvas.width, logicalHeight: canvas.height, targets };
  });
  expect(geometry.logicalWidth).toBe(426);
  expect(geometry.logicalHeight).toBe(240);
  expect(geometry.width / geometry.height).toBeCloseTo(426 / 240, 3);
  expect(geometry.left).toBeGreaterThanOrEqual(-0.1);
  expect(geometry.top).toBeGreaterThanOrEqual(-0.1);
  expect(geometry.right).toBeLessThanOrEqual(geometry.viewportWidth + 0.1);
  expect(geometry.bottom).toBeLessThanOrEqual(geometry.viewportHeight + 0.1);
  expect(geometry.clear).toBe(true);
  expect(geometry.fullFit || geometry.railFit || geometry.sideFit).toBe(true);
  expect(geometry.overflow).toBe(false);
  for (const target of geometry.targets) expect(target).toEqual({ inside: true, clickable: true });
  if (await page.getByRole('button', { name: 'Resume', exact: true }).count()) {
    await expect(page.getByRole('button', { name: 'Sound', exact: true })).toBeInViewport();
    await expect(page.getByRole('button', { name: 'Controller rumble', exact: true })).toBeInViewport();
  } else await expect(page.locator('#pause')).toBeInViewport();
}

test('uniform viewport fit keeps map, gameplay, pause and finish clear after resizing', async ({ page }, info) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await installTrailPilot(page);
  // The controller pilot accelerates game time. A real service rejects that clock.
  let score = 0;
  let elapsedTenths = 0;
  await page.route('**/api/finish', route => {
    const counts = route.request().postDataJSON();
    elapsedTenths = counts.elapsedTenths;
    score = calculateScore('plains', counts).total;
    return route.fulfill({ json: { score, ticket: 'top-ten', boards: { weekly: [], allTime: [] } } });
  });
  await page.route('**/api/scores', route => {
    const { initials, ticket } = route.request().postDataJSON();
    expect(ticket).toBe('top-ten');
    const rows = [{ initials, score, elapsedTenths }];
    return route.fulfill({ json: { status: 'saved', boards: { weekly: rows, allTime: rows } } });
  });
  await page.goto('/?debug=1');
  await expect(page.locator('#status')).toContainText('Title');
  const checkViewports = async (state: string): Promise<void> => {
    for (const viewport of VIEWPORT_CASES) {
      await page.setViewportSize(viewport);
      await expect.poll(async () => (await page.locator('main').boundingBox())?.height).toBe(viewport.height);
      await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      await expectClearViewport(page);
      if (state === 'map') await info.attach(`viewport-${viewport.width}x${viewport.height}`, {
        body: JSON.stringify(await page.evaluate(() => ({ width: innerWidth, height: innerHeight,
          devicePixelRatio, fullscreen: Boolean(document.fullscreenElement),
          canvas: document.querySelector('canvas')!.getBoundingClientRect().toJSON() }))),
        contentType: 'application/json',
      });
    }
  };
  await checkViewports('map');
  const competitive = page.getByRole('button', { name: 'Competitive', exact: true });
  await competitive.click();
  await page.getByRole('button', { name: 'QUARRY RUN', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Play QUARRY RUN', exact: true })).toHaveAttribute('aria-description', /Time bonus until 1:30\.0/);
  await page.getByRole('button', { name: 'PLAINS', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Play PLAINS', exact: true })).toHaveAttribute('aria-description', /Time bonus until 2:00\.0/);
  await page.getByRole('button', { name: 'Casual', exact: true }).click();
  await expect(competitive).toHaveAttribute('aria-pressed', 'false');
  await competitive.click();
  await page.keyboard.press('Space');
  await expect(page.locator('#status')).toContainText('Playing');
  await checkViewports('gameplay');
  await expect(page.locator('#game')).toHaveAttribute('aria-description', /^Score 0 · Time (?!0:00\.0$)\d+:\d\d\.\d$/);
  // Focused settings must not send Space through to jump or menu confirmation.
  const standingY = (await page.locator('#status').innerText()).match(/Y \d+/)![0];
  await page.locator('#pause').click();
  await page.getByRole('button', { name: 'Sound', exact: true }).focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Sound', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('button', { name: 'Controller rumble', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await page.getByRole('button', { name: 'Resume', exact: true }).click();
  await expect(page.locator('#status')).toContainText(standingY);
  await page.locator('#pause').click();
  await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
  const pausedScore = await page.locator('#game').getAttribute('aria-description');
  await checkViewports('pause');
  await expect(page.locator('#game')).toHaveAttribute('aria-description', pausedScore!);
  await page.keyboard.press('t');
  await expect(page.getByRole('button', { name: 'Keep playing', exact: true })).toBeVisible();
  await expectClearViewport(page);
  await page.getByRole('button', { name: 'Keep playing', exact: true }).click();
  await page.getByRole('button', { name: 'Resume', exact: true }).click();
  // Reach finish using the existing input-only controller pilot, not a scene hook.
  await acknowledgeTrailNeutral(page);
  await page.evaluate(dangers => {
    Object.assign((window as unknown as { trailPilot: object }).trailPilot, { active: true, controller: true, dangers });
  }, dangerXs(PLAINS_LEVEL));
  try {
    await expect(page.locator('#status')).toContainText('Finish', { timeout: 35_000 });
  } catch (error) {
    // Keep the pilot's input log only when the route fails, for debugging.
    await writeFile(info.outputPath('trail-pilot-input.jsonl'), await page.evaluate(() =>
      (window as unknown as { trailPilot: { inputEvents: object[] } }).trailPilot.inputEvents.map(event => JSON.stringify(event)).join('\n') + '\n'));
    throw error;
  }
  await expect(page.locator('#status')).toContainText(/Time \d+:\d\d\.\d · Time bonus [1-9]\d* · Final score [1-9]\d*/);
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Enter your initials');
  await expect(dialog.getByRole('button', { name: 'Skip' })).toBeInViewport();
  await page.keyboard.type('ace');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowUp');
  await expect(dialog.getByRole('spinbutton')).toHaveText(['A', 'D', 'E']);
  await dialog.getByRole('button', { name: 'Next letter 3' }).click();
  await acknowledgeTrailNeutral(page);
  await page.evaluate(() => { (window as unknown as { trailPad: { buttons: { pressed: boolean }[] } }).trailPad.buttons[0].pressed = true; });
  await expect(dialog.getByRole('listitem')).toContainText('ADF');
  await acknowledgeTrailNeutral(page);
  await page.keyboard.press('ArrowRight');
  await expect(dialog.getByRole('button', { name: 'All time' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expectResultsFirst(page);
  await checkViewports('finish');
  await page.keyboard.press('l');
  await expect(dialog.getByRole('button', { name: 'This week' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Play PLAINS', exact: true })).toBeVisible();
  await expect(competitive).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});


const dangerXs = (level: typeof PLAINS_LEVEL): number[] => level.entities
  .filter((entity) => entity.kind === 'slime' || entity.kind === 'hazard')
  // Traversal consumes this list from left to right. Entity order groups slimes
  // before hazards, which otherwise hides earlier stones until after the route.
  // Jump before entering any possible patrol position, not just its spawn centre.
  .map(entity => entity.patrol?.minX ?? entity.x)
  .sort((left, right) => left - right);

/** Observe the real title drawing without adding a production-only test API. */
async function observeTitleSelection(page: Page): Promise<void> {
  await page.addInitScript(() => {
    setInterval(() => {
      const selected = document.querySelector('.trail-menu button[aria-pressed="true"]');
      const canvas = document.querySelector('canvas');
      if (selected && canvas) canvas.dataset.titleSelection = `◀ ${selected.getAttribute('aria-label')} ▶`;
    }, 16);
  });
}


async function advancePastDanger(page: Page, dangers: readonly number[], progress: { index: number; lastX?: number }, pollIntervalMs = 100): Promise<string> {
  const status = await page.locator('#status').innerText();
  const x = Number(status.match(/X (\d+)/)?.[1] ?? 0);
  if (progress.lastX !== undefined && x < progress.lastX - 100) {
    const retryIndex = dangers.findIndex((dangerX) => dangerX >= x - 40);
    progress.index = retryIndex < 0 ? dangers.length : retryIndex;
  }
  progress.lastX = x;
  while (dangers[progress.index] !== undefined && dangers[progress.index] < x - 40) progress.index++;
  if (dangers[progress.index] !== undefined && x >= dangers[progress.index] - 60) {
    await page.keyboard.down('Space');
    await page.waitForTimeout(350);
    await page.keyboard.up('Space');
    progress.index++;
  } else {
    await page.waitForTimeout(pollIntervalMs);
  }
  return status;
}

test('production canvas loads, scales and recovers from focus loss', async ({ page, browser }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/?scene=foundation');
  await expect(page.locator('#status')).toHaveText('Foundation preview · Escape to pause · M to mute');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('width', '426');
  await expect(canvas).toHaveAttribute('height', '240');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)).toBe('rgb(12, 25, 34)');
  expect((await canvas.boundingBox())!.height).toBeCloseTo(724, 1);
  expect((await canvas.boundingBox())!.width).toBeCloseTo(724 * 426 / 240, 1);
  await page.setViewportSize({ width: 900, height: 600 });
  await expect.poll(async () => (await canvas.boundingBox())?.width).toBe(900);
  await page.keyboard.press('Escape');
  await expect(page.locator('#status')).toHaveText('Paused · Escape to resume');
  const pausedImage = await canvas.evaluate((element) => (element as HTMLCanvasElement).toDataURL());
  await page.evaluate(() => new Promise<void>((resolve) => {
    let frames = 0;
    const tick = () => { if (++frames === 10) resolve(); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }));
  expect(await canvas.evaluate((element) => (element as HTMLCanvasElement).toDataURL())).toBe(pausedImage);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(page.locator('#status')).toHaveText('Paused · Return to the game to continue');
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.locator('#status')).toHaveText('Paused · Escape to resume');
  await page.keyboard.press('Escape');
  await expect(page.locator('#status')).toContainText('Foundation preview');
  await page.keyboard.press('m');
  await expect(page.locator('#status')).toContainText('Muted');
  await page.locator('#pause').click();
  await expect(page.getByRole('button', { name: 'Sound', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Sound', exact: true }).click();
  await page.getByRole('button', { name: 'Resume', exact: true }).click();
  await expect(page.locator('#status')).not.toContainText('Muted');
  await reloadToMap(page);
  await expect(page.locator('#status')).toHaveText('Foundation preview · Escape to pause · M to mute');
  expect(errors).toEqual([]);
  await info.attach('browser-version', { body: browser.version(), contentType: 'text/plain' });
});

for (const url of ['/', '/?scene=adventure']) {
  test(`${url} starts and reloads on the trail map with Plains selected and no picture story`, async ({ page }) => {
    const errors: string[] = [], storyRequests: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { if (request.url().includes('/assets/story/')) storyRequests.push(request.url()); });
    await installTrailPilot(page);
    const canvas = page.locator('canvas');
    const expectMap = async (): Promise<void> => {
      await expect(page.locator('#status')).toContainText('Adventure preview · Title', { timeout: 15000 });
      await expect(page.getByRole('button', { name: 'PLAINS', exact: true })).toHaveAttribute('aria-pressed', 'true');
      await expect(page.getByRole('button', { name: 'Play PLAINS', exact: true })).toBeVisible();
      await expect(page.locator('.trail-menu button')).toHaveCount(LEVELS.length + 4);
      await expect(page.getByRole('button', { name: 'Casual', exact: true })).toHaveAttribute('aria-pressed', 'true');
      for (const name of ['Skip story', 'Next picture', 'Replay story', 'View reunion picture']) {
        await expect(page.getByRole('button', { name, exact: true })).toHaveCount(0);
      }
      await expect(canvas).toHaveAttribute('aria-label', 'Tiny Turbo Trails game');
    };
    await page.goto(url);
    await expectMap();
    // The retired R key and controller View button are inert on the map.
    await page.keyboard.press('r');
    await page.evaluate(() => {
      const state = window as unknown as { trailPilot: { controller: boolean }; trailPad: { buttons: { pressed: boolean }[] } };
      state.trailPilot.controller = true; state.trailPad.buttons[8].pressed = true;
    });
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    await page.evaluate(() => { (window as unknown as { trailPad: { buttons: { pressed: boolean }[] } }).trailPad.buttons[8].pressed = false; });
    await expectMap();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('button', { name: 'Competitive', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await expectMap();
    await page.keyboard.press('Space');
    await expect(page.locator('#status')).toContainText('Adventure preview · Playing');
    await expect(canvas).not.toHaveAttribute('aria-description', /Score|Time/);
    expect(storyRequests).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('adventure mute control updates the audio state', async ({ page }) => {
  await openAdventure(page, '/?scene=adventure');
  await page.locator('#pause').click();
  const sound = page.getByRole('button', { name: 'Sound', exact: true });
  await sound.click(); await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Resume', exact: true }).click();
  await expect(page.locator('#status')).toContainText('Muted');
  await page.locator('#pause').click(); await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Resume', exact: true }).click();
  await expect(page.locator('#status')).not.toContainText('Muted');
});

test('adventure exposes retry when a required asset fails to load', async ({ page }) => {
  await page.route('**/assets/henry/henry-celebration.png', (route) => route.abort());
  await openAdventure(page, '/?scene=adventure');
  await expect(page.locator('#status')).toHaveText('Artwork could not load. Reload to retry.', { timeout: 15000 });
  await expect(page.locator('#retry')).toBeVisible();
  await page.unroute('**/assets/henry/henry-celebration.png');
  await retryToMap(page);
  await expect(page.locator('#status')).toContainText('Adventure preview · Title', { timeout: 15000 });
});

test('adventure can complete the forgiving route and replay directly with a fresh camera', { lock: 'native-route' }, async ({ page }) => {
  test.setTimeout(200_000);
  await page.setViewportSize({ width: 426, height: 300 });
  await openAdventure(page, '/?scene=adventure&debug=1');
  expect((await page.locator('canvas').boundingBox())!.width).toBe(426);
  expect((await page.locator('canvas').boundingBox())!.height).toBe(240);
  await expect(page.locator('#status')).toContainText('Adventure preview · Title', { timeout: 15000 });
  await page.keyboard.press('Space');
  await expect(page.locator('#status')).toContainText('Adventure preview · Playing', { timeout: 15000 });
  await page.keyboard.down('ArrowRight');
  // The compact Plains route retains ordinary held-right traversal.
  // Jump near hazards so health loss does not intentionally return the run to a checkpoint.
  const progress = { index: 0 };
  const dangers = dangerXs(PLAINS_LEVEL);
  for (let step = 0; step < 1100; step++) {
    const status = await advancePastDanger(page, dangers, progress);
    if (status.includes('Finish')) break;
  }
  await page.keyboard.up('ArrowRight');
  await expect(page.locator('#status')).toContainText('Adventure preview · Finish', { timeout: 5000 });
  await expectResultsFirst(page);
  await expect(page.getByRole('button', { name: 'Replay', exact: true })).toBeVisible();
  const finishStatus = await page.locator('#status').innerText();
  expect(finishStatus).toMatch(new RegExp(`Gems [1-9]\\d*/${PLAINS_LEVEL.entities.filter((entity) => entity.kind === 'gem').length}\\b`));
  const celebrationPixels = await page.locator('canvas').evaluate((element) => {
    const canvas = element as HTMLCanvasElement;
    const ctx = canvas.getContext('2d')!;
    const pixels = ctx.getImageData(256, 87, 48, 64).data;
    let matches = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i] > 190 && pixels[i + 1] > 120 && pixels[i + 1] < 240 && pixels[i + 2] < 100 && pixels[i + 3] > 0) matches++;
    }
    return matches;
  });
  expect(celebrationPixels).toBeGreaterThan(20);
  // The first visible finish frame can precede the neutral simulation step that rearms Space.
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await selectReplayWithKeyboard(page);
  await page.keyboard.press('Space');
  await expect(page.locator('#status')).toContainText('Adventure preview · Playing', { timeout: 15000 });
  await expect(page.locator('#status')).toContainText('X 60');
});

test('adventure pause freezes progress and reload starts a fresh in-memory run', async ({ page }) => {
  await openAdventure(page, '/?scene=adventure&debug=1');
  await expect(page.locator('#status')).toContainText('Adventure preview · Title', { timeout: 15000 });
  await page.keyboard.press('Space');
  await expect(page.locator('#status')).toContainText('Adventure preview · Playing', { timeout: 15000 });
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(220);
  await page.keyboard.up('ArrowRight');
  const progressed = await page.locator('#status').innerText();
  const progressedX = Number(progressed.match(/X (\d+)/)?.[1] ?? 0);
  expect(progressedX).toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('#status')).toHaveText('Paused · Escape to resume');
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
  const pausedImage = await page.locator('canvas').evaluate((element) => (element as HTMLCanvasElement).toDataURL());
  await page.waitForTimeout(250);
  expect(await page.locator('canvas').evaluate((element) => (element as HTMLCanvasElement).toDataURL())).toBe(pausedImage);
  await page.keyboard.press('Escape');
  await expect(page.locator('#status')).toContainText('Adventure preview · Playing');
  await reloadToMap(page);
  await expect(page.locator('#status')).toContainText('Adventure preview · Title', { timeout: 15000 });
});

test('pause return works through pointer, Tab, Enter and focused Space, and cancels on focus loss', async ({ page }) => {
  await openAdventure(page, '/?scene=adventure');
  await page.getByRole('button', { name: `Play ${PLAINS_LEVEL.name}`, exact: true }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Return to Trails', exact: true }).click();
  await page.getByRole('button', { name: 'Keep playing', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Resume', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Return to Trails', exact: true })).toBeFocused();
  await page.keyboard.down('Enter');
  await expect(page.getByRole('button', { name: 'Keep playing', exact: true })).toBeVisible();
  await page.keyboard.down('Enter');
  await expect(page.locator('#status')).toContainText('Paused');
  await page.keyboard.up('Enter');
  await expect(page.getByRole('button', { name: 'Keep playing', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await expect(page.locator('#status')).toContainText('Title');
  await page.getByRole('button', { name: `Play ${PLAINS_LEVEL.name}`, exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
  await page.keyboard.press('t');
  await expect(page.getByRole('button', { name: 'Keep playing', exact: true })).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(page.getByRole('button', { name: 'Return to Trails', exact: true })).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
  await page.keyboard.press('t');
  await page.getByRole('button', { name: 'Return to Trails', exact: true }).click();
  await expect(page.locator('#status')).toContainText('Title');
});

test('default main menu accepts controller primary-button start, Start pause and D-pad movement', async ({ page }) => {
  await observeTitleSelection(page);
  await page.addInitScript(() => {
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 }));
    const pad = {
      id: 'browser-smoke-controller', index: 0, connected: true, mapping: 'standard', timestamp: 0,
      axes: [0, 0, 0, 0], buttons, vibrationActuator: null,
    };
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
    Object.assign(window, { smokeController: pad });
  });
  await openAdventure(page, '/');
  await expect(page.locator('#status')).toContainText('Adventure preview · Title', { timeout: 15000 });
  await page.evaluate(() => {
    const pad = (window as unknown as { smokeController: { buttons: { pressed: boolean }[] } }).smokeController;
    pad.buttons[15].pressed = true;
  });
  await expect(page.locator('canvas')).toHaveAttribute('data-title-selection', '◀ QUARRY RUN ▶');
  await page.evaluate(() => {
    const pad = (window as unknown as { smokeController: { buttons: { pressed: boolean }[] } }).smokeController;
    pad.buttons[15].pressed = false;
    pad.buttons[0].pressed = true;
  });
  await expect(page.locator('#status')).toContainText('Adventure preview · Playing');
  await page.evaluate(() => {
    const pad = (window as unknown as { smokeController: { axes: number[]; buttons: { pressed: boolean }[] } }).smokeController;
    pad.buttons[0].pressed = false;
    pad.axes[0] = 1;
    pad.buttons[15].pressed = true;
  });
  await page.waitForTimeout(120);
  await page.evaluate(() => {
    const pad = (window as unknown as { smokeController: { axes: number[]; buttons: { pressed: boolean }[] } }).smokeController;
    pad.axes[0] = 0;
    pad.buttons[15].pressed = false;
    pad.buttons[9].pressed = true;
  });
  await expect(page.locator('#status')).toHaveText('Paused · Start to resume');
  await page.evaluate(() => {
    const pad = (window as unknown as { smokeController: { buttons: { pressed: boolean }[] } }).smokeController;
    pad.buttons[9].pressed = false;
  });
  await page.waitForTimeout(40);
  await page.evaluate(() => {
    const pad = (window as unknown as { smokeController: { buttons: { pressed: boolean }[] } }).smokeController;
    pad.buttons[9].pressed = true;
  });
  await expect(page.locator('#status')).toContainText('Adventure preview');
});


test('all six trail previews show cached gameplay and the map requests no story artwork', async ({ page }) => {
  test.setTimeout(90_000);
  const storyRequests: string[] = [];
  page.on('request', request => { if (request.url().includes('/assets/story/')) storyRequests.push(request.url()); });
  await page.setViewportSize({ width: 426, height: 240 });
  await page.addInitScript(() => {
    const probe = { pixels: undefined as Uint8ClampedArray | undefined };
    Object.assign(window, { trailPreviewProbe: probe });
    const fill = CanvasRenderingContext2D.prototype.fillRect;
    CanvasRenderingContext2D.prototype.fillRect = function (x, y, width, height) {
      if (x === 0 && y === 0 && width === 426 && height === 240) this.canvas.dataset.landmarkDraws = '0';
      return fill.call(this, x, y, width, height);
    };
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (image: CanvasImageSource, ...coordinates: number[]) {
      if (image instanceof HTMLImageElement && image.src.endsWith('/assets/overworld/landmarks.png')) {
        this.canvas.dataset.landmarkDraws = String(Number(this.canvas.dataset.landmarkDraws ?? 0) + 1);
      }
      const result = Reflect.apply(draw, this, [image, ...coordinates]);
      if (image instanceof HTMLCanvasElement && coordinates.join(',') === '287,84,126,71') {
        // Read the actual scaled draw so GPU/CPU resampling differences cannot affect the comparison.
        probe.pixels = this.getImageData(287, 84, 126, 71).data;
      }
      return result;
    };
  });
  await openAdventure(page, '/?scene=adventure');
  const canvas = page.locator('canvas');
  for (const level of LEVELS) {
    await page.getByRole('button', { name: level.name, exact: true }).click();
    await expect(page.getByRole('button', { name: `Play ${level.name}`, exact: true })).toBeVisible();
    await expect(canvas).toHaveAttribute('data-landmark-draws', '6');
    expect(await canvas.evaluate(async (element) => {
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const pixels = (element as HTMLCanvasElement).getContext('2d')!.getImageData(287, 84, 126, 71).data;
      const reference = (window as unknown as { trailPreviewProbe: { pixels?: Uint8ClampedArray } }).trailPreviewProbe.pixels;
      return Boolean(reference && pixels.every((value, index) => value === reference[index]));
    })).toBe(true);
  }
  await page.getByRole('button', { name: 'PLAINS', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Replay story', exact: true })).toHaveCount(0);
  await expect(page.locator('#status')).toContainText('Title');
  expect(storyRequests).toEqual([]);
});

// Drive the real input boundary and simulation faster without production test hooks.
async function installTrailPilot(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0, touched: false }));
    const pad = { connected: true, mapping: 'standard', axes: [0, 0], buttons };
    const pilot = { active: false, lastActive: false, controller: false, dangers: [] as number[], index: 0, lastX: 0, jumpUntil: 0, jumping: false, pauseAt: 0, frozen: false, advanceMs: 0, polls: 0, neutralPoll: 0, inputEvents: [] as object[] };
    Object.assign(window, { trailPad: pad, trailPilot: pilot });
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => {
      pilot.polls++;
      const neutral = pilot.controller && pad.axes.every(axis => axis === 0) && buttons.every(button => !button.pressed);
      if (neutral) pilot.neutralPoll = pilot.polls;
      pilot.inputEvents.push({ kind: 'poll', time: performance.now(), poll: pilot.polls, neutral,
        controller: pilot.controller, axis: pad.axes[0], status: document.querySelector('#status')?.textContent, buttons: buttons.flatMap((button, index) => button.pressed ? [index] : []) });
      return pilot.controller ? [pad] : [];
    } });
    let previousTime: number | undefined; let presentationTime = 0;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => raf((now) => {
      if (pilot.frozen) { previousTime = now; callback(presentationTime); return; }
      const status = document.querySelector('#status')?.textContent ?? '';
      if (pilot.active) {
        const x = Number(status.match(/X (\d+)/)?.[1] ?? 0);
        if (pilot.pauseAt && x >= pilot.pauseAt) {
          pilot.frozen = true; previousTime = now; callback(presentationTime); return;
        }
        if (x < pilot.lastX - 100) pilot.index = Math.max(0, pilot.dangers.findIndex(d => d >= x - 30));
        pilot.lastX = x;
        if (status.includes('Finish')) pilot.active = false;
        else if (pilot.dangers[pilot.index] !== undefined && x >= pilot.dangers[pilot.index] - 65) {
          pilot.jumpUntil = now + 65; pilot.index++;
        }
      }
      const jumping = pilot.active && now < pilot.jumpUntil;
      if (pilot.controller) {
        if (pilot.active) { pad.axes[0] = 1; pad.buttons[0].pressed = jumping; }
        else if (pilot.lastActive) { pad.axes[0] = 0; pad.buttons[0].pressed = false; }
      } else {
        if (pilot.active) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' }));
        else if (pilot.lastActive) window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowRight' }));
        if (jumping !== pilot.jumping) window.dispatchEvent(new KeyboardEvent(jumping ? 'keydown' : 'keyup', { code: 'Space' }));
      }
      pilot.jumping = jumping;
      pilot.lastActive = pilot.active;
      presentationTime += pilot.advanceMs; pilot.advanceMs = 0;
      presentationTime += previousTime === undefined ? 0 : (now - previousTime) * (status.includes('Playing') ? 6 : 1);
      previousTime = now;
      callback(presentationTime);
    });
  });
}

/** Arm fresh controller controls only after the actual app has sampled neutral. */
async function acknowledgeTrailNeutral(page: Page): Promise<void> {
  const afterClear = await page.evaluate(() => {
    const state = window as unknown as {
      trailPilot: { active: boolean; controller: boolean; polls: number };
      trailPad: { axes: number[]; buttons: { pressed: boolean }[] };
    };
    Object.assign(state.trailPilot, { active: false, controller: true });
    state.trailPad.axes.fill(0);
    state.trailPad.buttons.forEach(button => { button.pressed = false; });
    return state.trailPilot.polls;
  });
  await expect.poll(() => page.evaluate(() => (window as unknown as {
    trailPilot: { neutralPoll: number };
  }).trailPilot.neutralPoll)).toBeGreaterThan(afterClear);
  await page.evaluate(afterClear => {
    const pilot = (window as unknown as { trailPilot: { neutralPoll: number; inputEvents: object[] } }).trailPilot;
    pilot.inputEvents.push({ kind: 'neutral-ack', time: performance.now(), afterClear, poll: pilot.neutralPoll });
  }, afterClear);
}



test('every destination accepts keyboard and standard-controller selection and start', async ({ page }) => {
  await installTrailPilot(page);
  for (const controller of [false, true]) for (const [index, level] of LEVELS.entries()) {
    await openAdventure(page, '/?debug=1');
    await expect(page.getByRole('button', { name: 'PLAINS', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.evaluate(controller => { (window as unknown as { trailPilot: { controller: boolean } }).trailPilot.controller = controller; }, controller);
    for (let step = 0; step < index; step++) {
      if (controller) {
        await page.evaluate(() => { (window as unknown as { trailPad: { buttons: { pressed: boolean }[] } }).trailPad.buttons[15].pressed = true; });
        await page.waitForTimeout(60);
        await page.evaluate(() => { (window as unknown as { trailPad: { buttons: { pressed: boolean }[] } }).trailPad.buttons[15].pressed = false; });
      } else await page.keyboard.press('ArrowRight', { delay: 60 });
      await page.waitForTimeout(60);
    }
    await expect(page.getByRole('button', { name: level.name, exact: true })).toHaveAttribute('aria-pressed', 'true');
    if (controller) await page.evaluate(() => { (window as unknown as { trailPad: { buttons: { pressed: boolean }[] } }).trailPad.buttons[0].pressed = true; });
    else await page.keyboard.press('Space', { delay: 60 });
    await expect(page.locator('#status')).toContainText('Playing');
    await expect(page.locator('#status')).toContainText(`X ${level.start.x}`);
  }
});

/** Startup lands directly on the trail map (or the retry screen); never a picture story. */
/** Trail results come first: no activity covers them, and word building is an explicit choice beside the default. */
async function expectResultsFirst(page: Page, defaultAction: 'Next trail' | 'Map' = 'Next trail', timeout?: number): Promise<void> {
  await expect(page.getByRole('button', { name: 'Build your word', exact: true })).toBeVisible(timeout === undefined ? undefined : { timeout });
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: defaultAction, exact: true })).toHaveAttribute('aria-pressed', 'true');
}

const releasedFrames = (page: Page) => page.evaluate(() => new Promise<void>(resolve => {
  requestAnimationFrame(start => {
    const releasedFrame = (now: number): void => {
      if (now - start >= 50) resolve();
      else requestAnimationFrame(releasedFrame);
    };
    requestAnimationFrame(releasedFrame);
  });
}));

/** Replay sits left of the default action. A real held ArrowLeft selects it once neutral input has rearmed the results. */
async function selectReplayWithKeyboard(page: Page): Promise<void> {
  await releasedFrames(page);
  await page.keyboard.down('ArrowLeft');
  await expect(page.getByRole('button', { name: 'Replay', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.up('ArrowLeft');
  await releasedFrames(page);
}

/**
 * Opens word building deliberately from the results: a pointer click, Tab focus and Enter, or real arrow/D-pad
 * steps to the highlighted Build your word action and a held Space/face press that acts once.
 */
async function openWordActivity(page: Page, method: 'pointer' | 'keyboard' | 'controller',
  { pad = 'trailPad', keyboard = 'arrows' }: { pad?: string; keyboard?: 'arrows' | 'tab' } = {}): Promise<void> {
  const build = page.getByRole('button', { name: 'Build your word', exact: true });
  const press = (button: number, pressed: boolean) => page.evaluate(({ pad, button, pressed }) => {
    (window as unknown as Record<string, { buttons: { pressed: boolean }[] }>)[pad].buttons[button].pressed = pressed;
  }, { pad, button, pressed });
  if (method === 'pointer') await build.click();
  else if (method === 'keyboard' && keyboard === 'tab') {
    for (let step = 0; step < 8 && !await build.evaluate(button => button === document.activeElement); step++) await page.keyboard.press('Tab');
    await expect(build).toBeFocused();
    await expect(build).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Enter');
  } else {
    if (method === 'controller' && pad === 'trailPad') await page.evaluate(() => { (window as unknown as { trailPilot: { controller: boolean } }).trailPilot.controller = true; });
    await releasedFrames(page);
    for (let step = 0; step < 4 && await build.getAttribute('aria-pressed') !== 'true'; step++) {
      const before = await page.locator('.trail-menu button[aria-pressed="true"]').getAttribute('aria-label');
      if (method === 'controller') await press(15, true); else await page.keyboard.down('ArrowRight');
      await expect(page.locator('.trail-menu button[aria-pressed="true"]')).not.toHaveAttribute('aria-label', before!);
      if (method === 'controller') await press(15, false); else await page.keyboard.up('ArrowRight');
      await releasedFrames(page);
    }
    await expect(build).toHaveAttribute('aria-pressed', 'true');
    if (method === 'controller') await press(0, true); else await page.keyboard.down('Space');
    await expect(page.getByRole('dialog')).toBeVisible();
    // The held confirmation must not also act inside the activity: selection and progress stay unchanged.
    const activityState = () => page.evaluate(() => ({ status: document.querySelector('#status')!.textContent!.replace(/ · (Muted|M to).*$/, ''),
      selected: document.querySelector('.trail-menu button[aria-pressed="true"]')?.getAttribute('aria-label'),
      labels: [...document.querySelectorAll('.trail-menu button')].map(button => button.getAttribute('aria-label')) }));
    const opened = await activityState();
    await releasedFrames(page);
    expect(await activityState()).toEqual(opened);
    if (method === 'controller') await press(0, false); else await page.keyboard.up('Space');
    await releasedFrames(page);
    expect(await activityState()).toEqual(opened);
  }
  await expect(page.getByRole('dialog')).toBeVisible();
}

async function waitForMap(page: Page): Promise<void> {
  await expect(page.locator('#status')).not.toContainText('Loading artwork', { timeout: 15000 });
  await expect(page.locator('#status')).not.toContainText('Story');
}
async function openAdventure(page: Page, url: string): Promise<void> {
  await page.goto(url); await waitForMap(page);
}
async function reloadToMap(page: Page): Promise<void> {
  await page.reload(); await waitForMap(page);
}

async function retryToMap(page: Page): Promise<void> {
  // Retry reloads the document. Wait for that navigation before inspecting status,
  // otherwise the old error page can be mistaken for a finished loading screen.
  await Promise.all([page.waitForEvent('load'), page.locator('#retry').click()]);
  await waitForMap(page);
}


test('trail map supports keyboard, pointer and controller without timed screens or repeated starts', async ({ page }) => {
  await installTrailPilot(page);
  await page.goto('/?debug=1');
  const canvas = page.locator('canvas');
  const status = page.locator('#status');
  await waitForMap(page);
  // Nothing advances on a timer: the map waits for the player.
  await page.waitForTimeout(500);
  await expect(status).toContainText('Title');
  await expect(page.getByRole('button', { name: 'PLAINS', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const competitive = page.getByRole('button', { name: 'Competitive', exact: true });
  await competitive.focus();
  await page.keyboard.press('Space');
  await expect(competitive).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'PLAINS', exact: true })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(competitive).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('m');
  await page.keyboard.press('Escape');
  await expect(status).toContainText('Paused');
  await expect(page.getByRole('button', { name: 'Play PLAINS' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(status).toContainText('Title');
  await page.getByRole('button', { name: 'QUARRY RUN', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Play QUARRY RUN' })).toBeVisible();
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await page.evaluate(() => {
    const state = window as unknown as { trailPilot: { controller: boolean }; trailPad: { buttons: { pressed: boolean }[] } };
    state.trailPilot.controller = true; state.trailPad.buttons[14].pressed = true;
  });
  await expect(page.getByRole('button', { name: 'PLAINS', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => { (window as unknown as { trailPad: { buttons: { pressed: boolean }[] } }).trailPad.buttons[14].pressed = false; });
  // A held Space on a focused native control acts once and never also starts the selected trail.
  await page.getByRole('button', { name: 'Open stickers', exact: true }).focus();
  await page.keyboard.down('Space');
  await expect(page.getByRole('button', { name: 'Return to map', exact: true })).toBeVisible();
  await page.waitForTimeout(200);
  await expect(status).not.toContainText('Playing');
  await page.keyboard.up('Space');
  await page.getByRole('button', { name: 'Return to map', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Play PLAINS' })).toBeVisible();
  await expect(status).toContainText('Title');
  await acknowledgeTrailNeutral(page);
  const press = (index: number) => page.evaluate(index => {
    (window as unknown as { trailPad: { buttons: { pressed: boolean }[] } }).trailPad.buttons[index].pressed = true;
  }, index);
  await press(13);
  await expect(competitive).toHaveAttribute('aria-pressed', 'true');
  await acknowledgeTrailNeutral(page);
  await press(0);
  await expect(status).toContainText('Playing · Competitive');
  await expect(status).toContainText('X 60');
  await acknowledgeTrailNeutral(page);
  await expect(canvas).toHaveAttribute('aria-label', /Letter bag|Tiny Turbo Trails game/);
  await expect(canvas).toHaveAttribute('aria-description', /Score 0 · Time /);

  // Focus recovery must preserve the last displayed time even after a long interruption.
  const [before, after] = await canvas.evaluate(async canvas => {
    const before = canvas.getAttribute('aria-description');
    window.dispatchEvent(new Event('blur'));
    (window as unknown as { trailPilot: { advanceMs: number } }).trailPilot.advanceMs = 10_000;
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    window.dispatchEvent(new Event('focus'));
    return [before, canvas.getAttribute('aria-description')];
  });
  expect(after).toBe(before);
  await expect(canvas).not.toHaveAttribute('aria-description', before!);
});


async function startInputTimbers(page: Page): Promise<void> {
  await installTimberKeyboardPilot(page);
  await page.addInitScript(() => {
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0, touched: false }));
    const pad = { connected: true, mapping: 'standard', axes: [0, 0], buttons };
    const pilot = { controller: false };
    Object.assign(window, { trailPad: pad, trailPilot: pilot });
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => pilot.controller ? [pad] : [] });
  });
  await openAdventure(page, '/?debug=1');
  await page.getByRole('button', { name: 'TREETOP TIMBERS', exact: true }).click();
  await page.getByRole('button', { name: 'Play TREETOP TIMBERS', exact: true }).click();
}


test('educational manual assembly keyboard Space places actual letters and earns only after TREE', async ({ page }) => {
  test.setTimeout(120_000);
  await startInputTimbers(page);
  expect(await runTimberStages(page, TIMBER_ONLY_E2_ASCENT)).toMatchObject({ done: true, error: '' });
  await expectResultsFirst(page, 'Next trail', 25_000);
  await page.getByRole('button', { name: 'Build your word', exact: true }).click();
  await page.getByRole('button', { name: 'Find more letters', exact: true }).click();
  expect(await runTimberStages(page, [{ kind: 'walk', x: 350 }, { kind: 'walk', x: 290 }, { kind: 'finish' }])).toMatchObject({ done: true, error: '' });
  await expectResultsFirst(page, 'Next trail', 25_000);
  await openWordActivity(page, 'keyboard');
  await expect(page.locator('#status')).toContainText('Build TREE · _ _ _ _ · Bag 4/4');
  await expect(page.getByRole('button', { name: /^Letter / })).toHaveCount(4);
  await page.setViewportSize({ width: 426, height: 300 });
  const frames = async () => page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await frames();
  await page.setViewportSize({ width: 320, height: 240 }); await frames();
  await expectClearViewport(page);
  await page.setViewportSize({ width: 426, height: 300 }); await frames();
  const frozen = await page.locator('canvas').screenshot();
  await frames(); await frames();
  expect((await page.locator('canvas').screenshot()).equals(frozen)).toBe(true);
  const activate = async (name: string, hold = false) => {
    for (let i = 0; i < 12 && !await page.getByRole('button', { name, exact: true }).evaluate(button => button === document.activeElement); i++) await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name, exact: true })).toBeFocused();
    if (hold) await page.keyboard.down('Space');
    else await page.keyboard.press(name.startsWith('Space ') ? 'Space' : 'Enter');
  };
  for (const [slot, letter] of ['T', 'R', 'E 2', 'E 1'].entries()) {
    await activate(`Letter ${letter}`); await activate(`Space ${slot + 1}: empty`, slot === 3);
    if (slot < 3) await expect(page.getByRole('button', { name: `Space ${slot + 1}: ${letter[0]}`, exact: true })).toBeVisible();
    else await expect(page.getByRole('button', { name: 'Done', exact: true })).toBeFocused();
    if (slot < 3) await expect(page.locator('#status')).not.toContainText('Tree sticker earned!');
  }
  await expect(page.locator('#status')).toContainText('Tree sticker earned!');
  await expect(page.locator('#status')).toContainText('T R E E');
  for (let frame = 0; frame < 8; frame++) {
    await page.keyboard.down('Space');
    await frames();
    await expect(page.getByRole('button', { name: 'Done', exact: true })).toBeFocused();
  }
  await page.keyboard.up('Space');
  await frames();
  await expect(page.getByRole('button', { name: 'Done', exact: true })).toBeFocused();
  const success = await page.locator('canvas').screenshot();
  await frames(); await frames();
  expect((await page.locator('canvas').screenshot()).equals(success)).toBe(true);
  await expect(page.getByRole('button', { name: /^Letter / })).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 240 }); await frames();
  await expectClearViewport(page);
  await activate('Done', true);
  for (let frame = 0; frame < 8; frame++) {
    await page.keyboard.down('Space');
    await frames();
    await expect(page.getByRole('button', { name: 'Next trail', exact: true })).toBeFocused();
  }
  await page.keyboard.up('Space');
  await frames();
  await expect(page.getByRole('button', { name: 'Next trail', exact: true })).toBeFocused();
  // Leaving restores the default onward action, never Replay.
  await expectResultsFirst(page);
  await openWordActivity(page, 'pointer');
  await expect(page.getByRole('button', { name: 'Done', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expectResultsFirst(page);
  await expect(page.getByRole('button', { name: 'Next trail', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  await page.getByRole('button', { name: 'Open stickers', exact: true }).click();
  await expect(page.locator('#status')).toContainText('1/6 stickers');
});

test('visible Pause exposes independent settings with native focus and no held activation leak', async ({ page }) => {
  await openAdventure(page, '/?debug=1');
  const pause = page.getByRole('button', { name: 'Pause', exact: true });
  const resume = page.getByRole('button', { name: 'Resume', exact: true });
  const sound = page.getByRole('button', { name: 'Sound', exact: true });
  const rumble = page.getByRole('button', { name: 'Controller rumble', exact: true });
  await expect(pause).toBeVisible();
  await pause.click();
  await expect(resume).toBeFocused();
  await expect(page.getByRole('navigation', { name: 'Pause navigation' })).toHaveAttribute('aria-description', /Space\/Enter.*M: sound/);
  await expect(page.getByRole('button', { name: 'Return to Trails', exact: true })).toHaveCount(0);
  for (const [s, r] of [[true, true], [false, true], [false, false], [true, false]]) {
    await expect(sound).toHaveAttribute('aria-pressed', String(s));
    await expect(rumble).toHaveAttribute('aria-pressed', String(r));
    await sound.focus(); await expect(sound).toBeFocused();
    await rumble.focus(); await expect(rumble).toBeFocused();
    await expect(sound).toHaveAttribute('aria-pressed', String(s));
    await expect(rumble).toHaveAttribute('aria-pressed', String(r));
    const toggle = s === r ? sound : rumble;
    await toggle.focus(); await page.keyboard.down('Space');
    await page.keyboard.down('Space');
    await expect(resume).toBeVisible();
    await page.keyboard.up('Space');
  }
  await page.keyboard.press('m');
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await expect(rumble).toHaveAttribute('aria-pressed', 'true');
  await resume.click();
  await expect(page.getByRole('button', { name: 'Play PLAINS', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Play PLAINS', exact: true }).click();
  await page.waitForTimeout(250);
  const standing = (await page.locator('#status').innerText()).match(/X \d+ Y \d+/)![0];
  for (const width of [426, 320, 1366]) {
    await page.emulateMedia({ reducedMotion: width === 320 ? 'reduce' : 'no-preference' });
    await page.setViewportSize({ width, height: width === 1366 ? 768 : 240 });
    const geometry = await pause.evaluate(button => {
      const bounds = button.getBoundingClientRect(), range = document.createRange(); range.selectNodeContents(button);
      const glyphs = range.getBoundingClientRect();
      return { quiet: glyphs.left >= bounds.left + 6 && glyphs.right <= bounds.right - 6
        && glyphs.top >= bounds.top + 6 && glyphs.bottom <= bounds.bottom - 6,
        hit: button.contains(document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2)) };
    });
    expect(geometry).toEqual({ quiet: true, hit: true });
    await pause.focus(); await page.keyboard.down('Enter');
    await expect(resume).toBeFocused();
    await page.keyboard.down('Enter');
    await expect(resume).toBeVisible();
    await page.keyboard.up('Enter');
    await expectClearViewport(page);
    await resume.focus(); await page.keyboard.down('Space');
    await expect(page.locator('#game')).toBeFocused();
    await page.keyboard.down('Space'); await page.keyboard.up('Space');
    await expect(page.locator('#status')).toContainText(standing);
  }
  await pause.click();
  await page.evaluate(() => {
    for (const [type, code] of [['keydown', 'Escape'], ['keydown', 'ArrowRight'], ['keyup', 'ArrowRight'], ['keyup', 'Escape']])
      window.dispatchEvent(new KeyboardEvent(type, { code }));
  });
  await expect(page.locator('#status')).toContainText('Playing');
  await page.waitForTimeout(200);
  await expect(page.locator('#status')).toContainText(standing);
});




