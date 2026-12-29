import { expect, test, type Page } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { PLAINS_LEVEL } from '../src/world/level';
import { LEVELS } from '../src/world/levels';
import { calculateScore, formatRunTime } from '../src/game/scoring';

const VIEWPORT_CASES = [
  { width: 1280, height: 720 }, { width: 426, height: 240 }, { width: 320, height: 240 },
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
      const targets = Array.from(document.querySelectorAll<HTMLButtonElement>('#touch-controls button, #pause:not([hidden])'))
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
        utilitiesAvailable: !playing || targets.some(button => button.id === 'pause'),
        utilitiesClear: utilities.every(box => separate(box, bottomCentre) && box.top >= game.top - .1
          && box.right <= game.right + .1 && box.left >= game.left + game.width / 2),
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
      expect(paint.image).toContain('button.png');
      if (paint.held) expect(paint.outline).toBeGreaterThanOrEqual(3);
    }
    expect(layout.overflow).toBe(false);
    expect(layout.targets.every(Boolean)).toBe(true);
  };

  test('tablet controls hold, cancel and clear across pause, focus, resize and mode changes', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await openAdventure(page, '/?touch=1&debug=1');
    await expect(page.locator('#touch-controls')).toBeHidden();
    await clearCamera(page);
    await page.getByRole('button', { name: 'Stickers', exact: true }).click();
    await expect(page.locator('.trail-menu')).toHaveAttribute('role', 'dialog');
    await clearCamera(page);
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await page.getByRole('button', { name: 'Explore', exact: true }).click();
    await page.getByRole('button', { name: 'Skip', exact: true }).click();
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
    // The held-button layout check can take Henry onto the first slope.
    // Walk back to the flat start before comparing jump and landing heights.
    await hold(page, 'Move left');
    await expect.poll(async () => (await position(page)).x).toBeLessThanOrEqual(start.x);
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
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    await page.getByRole('button', { name: 'Settings' }).click();
    const touch = page.getByRole('button', { name: 'Touch buttons' });
    await touch.click();
    await expect(touch).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#touch-rail')).toBeHidden();
    await touch.press('Space');
    await expect(touch).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#touch-controls')).toBeHidden();
    await page.getByRole('button', { name: 'Done' }).click();
    await page.getByRole('button', { name: 'Resume' }).click();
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

  test('touch-capable tablets enable the controls automatically and can tap menus', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true });
    const page = await context.newPage();
    try {
      await installTrailPilot(page);
      await page.goto('/?debug=1');
      await page.getByRole('button', { name: 'Stickers' }).tap();
      await page.getByRole('button', { name: 'Back' }).tap();
      await page.getByRole('button', { name: 'Play', exact: true }).tap();
      await page.getByRole('button', { name: 'Settings' }).tap();
      await expect(page.getByRole('button', { name: 'Touch buttons' })).toHaveAttribute('aria-pressed', 'true');
      await page.getByRole('button', { name: 'Done' }).tap();
      await page.getByRole('button', { name: 'Show Race details', exact: true }).tap();
      await expect(page.getByRole('button', { name: 'Explore', exact: true })).toHaveAttribute('aria-pressed', 'false');
      await page.route('**/api/**', route => route.abort());
      await page.getByRole('button', { name: 'Top 10', exact: true }).tap();
      await expect(page.getByRole('dialog')).toContainText('Leaderboard unavailable');
      await page.getByRole('button', { name: 'Back', exact: true }).tap();
      await page.getByRole('button', { name: 'Stickers', exact: true }).tap();
      await page.getByRole('button', { name: 'Sandy Cove', exact: true }).tap();
      await page.getByRole('button', { name: 'Play this trail', exact: true }).tap();
      await expect(page.locator('#game')).toHaveAccessibleName(/Bus ride to SANDY COVE/);
      await expect(page.locator('#touch-controls')).toBeHidden();
      await page.getByRole('button', { name: 'Skip', exact: true }).tap();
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
      await page.getByRole('button', { name: 'Start again' }).tap();
      await page.getByRole('button', { name: 'Cancel' }).tap();
      await page.getByRole('button', { name: 'Settings' }).tap();
      await page.getByRole('button', { name: 'Sound', exact: true }).tap();
      await page.getByRole('button', { name: 'Done' }).tap();
      await page.getByRole('button', { name: 'Resume', exact: true }).tap();
      await expect(page.locator('#touch-controls')).toBeVisible();
      await expect(page.locator('#game')).toBeFocused();
      await build.tap();
      await page.evaluate(() => {
        Object.assign((window as unknown as { trailPilot: object }).trailPilot, { active: false, frozen: false });
      });
      await expect(page.locator('#touch-controls')).toBeHidden();
      const canvas = page.locator('#game');
      await expect(build).toHaveCount(0);
      await expect(canvas).toHaveAccessibleName(/Aim the turret.*Plain wall/);
      await page.getByRole('button', { name: 'Fan shell' }).tap();
      const box = (await canvas.boundingBox())!;
      await page.touchscreen.tap(box.x + box.width * 0.36, box.y + box.height * 0.6);
      await expect(canvas).toHaveAccessibleName(/Middle · Fan shell.*Plain wall/);
      await page.getByRole('button', { name: 'Place', exact: true }).tap();
      await expect(canvas).toHaveAccessibleName(/Fan shell placed/);
      await page.getByRole('button', { name: 'Exit', exact: true }).tap();
      await expect(page.getByRole('button', { name: 'Decorate' })).toBeVisible();
      await expect(canvas).toHaveAccessibleName(/Sandcastle built/);
    } finally { await context.close(); }
  });

  test('two native touch contacts can run and jump together', async ({ browser, browserName }) => {
    test.skip(browserName !== 'chromium', 'Native multi-contact injection uses Chromium CDP; other engines cover pointer input and tap menus separately.');
    const context = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true });
    const page = await context.newPage();
    try {
      await openAdventure(page, '/?debug=1');
      await page.getByRole('button', { name: 'Explore', exact: true }).tap();
      await page.getByRole('button', { name: 'Skip', exact: true }).tap();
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
    const main = document.querySelector('main')!;
    const targets = Array.from(document.querySelectorAll<HTMLButtonElement>('.trail-menu button, #pause:not([hidden])')).map(button => {
      const bounds = button.getBoundingClientRect();
      const cornerControl = button.id === 'pause' || button.getAttribute('aria-label') === 'Skip';
      return { largeEnough: !cornerControl || (bounds.width >= 44 && bounds.height >= 44),
        inside: bounds.left >= game.left - 0.1 && bounds.top >= game.top - 0.1
        && bounds.right <= game.right + 0.1 && bounds.bottom <= game.bottom + 0.1,
      clickable: document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2) === button };
    });
    return { width: game.width, height: game.height, left: game.left, top: game.top,
      right: game.right, bottom: game.bottom, viewportWidth: main.clientWidth, viewportHeight: main.clientHeight,
      fullFit: Math.abs(game.width - main.clientWidth) < 0.1 || Math.abs(game.height - main.clientHeight) < 0.1,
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
  expect(geometry.fullFit).toBe(true);
  expect(geometry.overflow).toBe(false);
  expect(geometry.targets.length).toBeGreaterThan(0);
  for (const target of geometry.targets) expect(target).toEqual({ inside: true, clickable: true, largeEnough: true });
}

test('uniform viewport fit keeps map, gameplay, pause and finish clear after resizing', async ({ page }, info) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await installTrailPilot(page);
  // The controller pilot accelerates game time. A real service rejects that clock.
  let tokens = 0;
  await page.route('**/api/runs', route => route.fulfill({ json: { token: 'run-' + ++tokens } }));
  let score = 0;
  let elapsedTenths = 0;
  await page.route('**/api/finish', route => {
    const counts = route.request().postDataJSON();
    expect(counts.token).toBe('run-2');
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
  const checkViewports = async (): Promise<void> => {
    for (const viewport of VIEWPORT_CASES) {
      await page.setViewportSize(viewport);
      await expect.poll(async () => (await page.locator('main').boundingBox())?.height).toBe(viewport.height);
      await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      await expectClearViewport(page);
    }
  };
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  const race = page.getByRole('button', { name: 'Race', exact: true });
  await page.getByRole('button', { name: 'Show Race details' }).click();
  await checkViewports();
  await page.getByRole('button', { name: 'QUARRY RUN', exact: true }).click();
  await expect(race).toHaveAttribute('aria-description', /Time bonus until 1:30\.0/);
  await page.getByRole('button', { name: 'PLAINS', exact: true }).click();
  await expect(race).toHaveAttribute('aria-description', /Time bonus until 2:00\.0/);
  await race.click();
  await expect(page.getByRole('button', { name: 'Skip', exact: true })).toBeInViewport();
  await expect(page.locator('#game')).not.toHaveAttribute('aria-description', /Score|Time/);
  expect(tokens).toBe(0);
  await page.keyboard.press('Space');
  await expect(page.locator('#status')).toContainText('Playing');
  await checkViewports();
  await expect(page.locator('#game')).toHaveAttribute('aria-description', /^Score 0 · Time (?!0:00\.0$)\d+:\d\d\.\d$/);
  const ghost = page.getByRole('button', { name: 'Ghost', exact: true });
  // Focused settings must not send Space through to jump or menu confirmation.
  const standingY = (await page.locator('#status').innerText()).match(/Y \d+/)![0];
  await page.locator('#pause').click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('button', { name: 'Sound', exact: true })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Sound', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('button', { name: 'Controller rumble', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(ghost).toHaveAttribute('aria-pressed', 'false');
  await expectClearViewport(page);
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'Resume', exact: true }).click();
  await expect(page.locator('#status')).toContainText(standingY);
  await page.locator('#pause').click();
  await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
  const pausedScore = await page.locator('#game').getAttribute('aria-description');
  await checkViewports();
  await expect(page.locator('#game')).toHaveAttribute('aria-description', pausedScore!);
  await page.keyboard.press('t');
  await expect(page.getByRole('button', { name: 'Stay', exact: true })).toBeVisible();
  await expectClearViewport(page);
  await page.getByRole('button', { name: 'Stay', exact: true }).click();
  await page.getByRole('button', { name: 'Start again' }).click();
  await expect(page.getByRole('dialog', { name: 'Start this trail again?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.getByRole('button', { name: 'Start again' }).click();
  await expect(page.locator('#status')).toContainText('Playing · Race');
  await expect.poll(() => tokens).toBe(2);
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
  // Updated leaderboard messages must not repeat the award.
  const best = 'Best time ' + formatRunTime(elapsedTenths);
  await expect(page.locator('#status')).toContainText(best);
  const award = page.locator('#finish-award');
  await expect(award).toHaveText('Sticker earned! Plains.');
  await expect(page.locator('#status')).not.toContainText('Sticker earned');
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
  await expectRaceResults(page);
  await expect(page.locator('#status')).toContainText(best);
  await checkViewports();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
  await expect(ghost).toHaveAttribute('aria-pressed', 'false');
  await ghost.click();
  await expect(ghost).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Done' }).click();
  await expectRaceResults(page);
  await expect(award).toHaveText('Sticker earned! Plains.');
  // The D-pad reaches Top 10 directly. Held confirm must leave it open.
  const press = async (index: number) => {
    await acknowledgeTrailNeutral(page);
    await page.evaluate(index => {
      (window as unknown as { trailPad: { buttons: { pressed: boolean }[] } }).trailPad.buttons[index].pressed = true;
    }, index);
  };
  await press(12);
  await expect(page.getByRole('button', { name: 'Top 10' })).toBeFocused();
  await press(0);
  await expect(dialog.getByRole('button', { name: 'This week' })).toBeVisible();
  await releasedFrames(page);
  await acknowledgeTrailNeutral(page);
  await dialog.getByRole('button', { name: 'Back' }).click();
  await page.keyboard.press('ArrowDown');
  await expectRaceResults(page);
  await page.keyboard.press('l');
  await expect(dialog.getByRole('button', { name: 'This week' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Back' }).click();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('button', { name: 'Again', exact: true })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.locator('#status')).toContainText('Playing · Race');
  await expect(page.locator('#status')).toContainText('X 60');
  await expect(award).toBeEmpty();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(ghost).toHaveAttribute('aria-pressed', 'true');
  await ghost.focus();
  await page.keyboard.press('Space');
  await expect(ghost).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  await page.getByRole('button', { name: 'Leave', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Explore', exact: true })).toBeVisible();
  await expect(race).toHaveAttribute('aria-pressed', 'true');
  expect(await race.getAttribute('aria-description')).toContain(best);
  await page.getByRole('button', { name: 'Stickers', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Sticker book' })).toHaveAttribute('aria-description', /1\/6 stickers.*Plains/);
  await expect(page.getByRole('button', { name: 'Plains', exact: true })).toHaveAttribute('aria-description', /Sticker in book/);
  await expectClearViewport(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'PLAINS', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Settings' }).click();
  await ghost.click();
  await expect(ghost).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.getByRole('button', { name: 'Show Race details' }).click();
  await expect(race).not.toHaveAttribute('aria-description', /Best time/);
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(ghost).toHaveAttribute('aria-pressed', 'false');
  expect(errors).toEqual([]);
});


const dangerXs = (level: typeof PLAINS_LEVEL): number[] => level.entities
  .filter((entity) => entity.kind === 'slime' || entity.kind === 'hazard')
  // Traversal consumes this list from left to right. Entity order groups slimes
  // before hazards, which otherwise hides earlier stones until after the route.
  // Jump before entering any possible patrol position, not just its spawn centre.
  .map(entity => entity.patrol?.minX ?? entity.x)
  .sort((left, right) => left - right);

test('production canvas loads, scales and recovers from focus loss', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/?scene=foundation');
  await expect(page.locator('#status')).toHaveText('Foundation preview · Escape to open Settings · M to mute');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('width', '426');
  await expect(canvas).toHaveAttribute('height', '240');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)).toBe('rgb(12, 25, 34)');
  expect((await canvas.boundingBox())!.height).toBeCloseTo(768, 1);
  expect((await canvas.boundingBox())!.width).toBeCloseTo(768 * 426 / 240, 1);
  await page.setViewportSize({ width: 900, height: 600 });
  await expect.poll(async () => (await canvas.boundingBox())?.width).toBe(900);
  await page.keyboard.press('Escape');
  await expect(page.locator('#status')).toHaveText('Settings');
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
  await expect(page.locator('#status')).toHaveText('Settings');
  await page.keyboard.press('Escape');
  await expect(page.locator('#status')).toContainText('Foundation preview');
  await page.keyboard.press('m');
  await expect(page.locator('#status')).toContainText('Muted');
  await page.locator('#pause').click();
  await expect(page.getByRole('button', { name: 'Sound', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Sound', exact: true }).click();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.locator('#status')).not.toContainText('Muted');
  await page.reload();
  await expect(page.locator('#status')).toHaveText('Foundation preview · Escape to open Settings · M to mute');
  expect(errors).toEqual([]);
});

test('both adventure routes open on Play and reloading resets the selection without contacting the score service', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => { if (request.url().includes('/api/')) requests.push(request.url()); });
  const status = page.locator('#status');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.goto('/');
  await expect(button('Play')).toBeVisible();
  await page.keyboard.press('e');
  await expect(button('Play this trail')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button('Play')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(button('Sound')).toBeFocused();
  await button('Done').click();
  await expect(button('Settings')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.down('Space');
  await expect(status).toContainText('Map · PLAINS · Explore');
  await page.keyboard.down('Space');
  await page.keyboard.up('Space');
  await page.keyboard.press('ArrowLeft');
  await expect(button('PLAINS')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await expect(status).toContainText('Map · QUARRY RUN · Race');
  await page.reload();
  await expect(button('Play')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(status).toContainText('Map · PLAINS · Explore');
  await page.keyboard.press('l');
  await page.keyboard.down('Enter');
  await expect(status).toContainText('Travelling · PLAINS · Explore');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(button('Skip')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(status).toContainText('Adventure preview · Playing');
  await expect(page.locator('#game')).not.toHaveAttribute('aria-description', /Score|Time/);
  await page.goto('/?scene=adventure');
  await expect(button('Play')).toBeVisible();
  await expect(status).toContainText('Adventure preview · Title');
  expect(requests).toEqual([]);
});

test('adventure mute control updates the audio state', async ({ page }) => {
  await page.goto('/?scene=adventure');
  await page.getByRole('button', { name: 'Settings' }).click();
  const sound = page.getByRole('button', { name: 'Sound', exact: true });
  await sound.click(); await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.locator('#status')).toContainText('Muted');
  await page.getByRole('button', { name: 'Settings' }).click(); await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.locator('#status')).not.toContainText('Muted');
});

test('adventure exposes retry when a required font fails to load', async ({ page }) => {
  await page.route('**/assets/fonts/Jersey10-Regular.ttf', (route) => route.abort());
  await page.goto('/?scene=adventure');
  await expect(page.locator('#status')).toHaveText('Game files could not load. Please try again.', { timeout: 15000 });
  await expect(page.locator('#retry')).toBeVisible();
  await page.unroute('**/assets/fonts/Jersey10-Regular.ttf');
  await Promise.all([page.waitForEvent('load'), page.locator('#retry').click()]);
  await expect(page.locator('#status')).toContainText('Adventure preview · Title', { timeout: 15000 });
});

test('adventure pause freezes progress and reload starts a fresh in-memory run', async ({ page }) => {
  await openAdventure(page, '/?scene=adventure&debug=1');
  await page.keyboard.press('Space');
  await expect(page.locator('#status')).toContainText('Travelling');
  await page.getByRole('button', { name: 'Skip', exact: true }).focus();
  await expect(page.locator('#status')).toContainText('Adventure preview · Playing', { timeout: 15000 });
  await expect(page.locator('#game')).toBeFocused();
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
  await page.reload();
  await expect(page.locator('#status')).toContainText('Adventure preview · Title', { timeout: 15000 });
});

test('both pause checks start on the safe action and losing focus cancels a pending leave', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openAdventure(page, '/?scene=adventure');
  await button('Explore').click();
  await page.keyboard.press('Escape');
  await expect(button('Resume')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button('Start again')).toBeFocused();
  await page.keyboard.down('Enter');
  await expect(button('Cancel')).toBeFocused();
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(button('Cancel')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button('Start again')).toBeFocused();
  await button('Map').click();
  await expect(button('Stay')).toBeFocused();
  await button('Leave').focus();
  // Even two taps before the next paint must confirm Stay, never the old selection.
  await page.evaluate(() => {
    for (const code of ['ArrowLeft', 'Enter']) {
      for (const type of ['keydown', 'keyup']) {
        document.activeElement!.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));
      }
    }
  });
  await expect(button('Map')).toBeFocused();
  await page.keyboard.press('t');
  await expect(button('Stay')).toBeFocused();
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(button('Leave')).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(button('Resume')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(button('Map')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(button('Stay')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await expect(page.locator('#status')).toContainText('Map · PLAINS · Explore');
});

test('a station accepts a drag, pauses the drop and releases controls on exit', async ({ page }) => {
  await openAdventure(page, '/?touch=1&debug=1');
  await page.getByRole('button', { name: 'QUARRY RUN', exact: true }).click();
  await page.getByRole('button', { name: 'Race', exact: true }).click();
  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  const cart = page.getByRole('button', { name: 'Minecart' });
  const game = page.locator('#game');
  await expect(game).toHaveAccessibleName(/hopper above the minecart lever/);
  await expect(cart).toHaveCount(0);
  await page.keyboard.down('ArrowRight');
  await expect(cart).toBeVisible();
  await page.keyboard.up('ArrowRight');
  await cart.click();
  await expect(game).toHaveAccessibleName(/Choose a hopper/);
  await expect(page.locator('#touch-controls')).toBeHidden();
  const score = await game.getAttribute('aria-description');
  const box = (await game.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 3);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.72, box.y + box.height * 0.7);
  await page.mouse.up();
  await expect(game).toHaveAccessibleName(/Heart hopper/);
  await page.getByRole('button', { name: 'Tip' }).click();
  await page.locator('#pause').click();
  await expect(page.getByRole('button', { name: 'Exit' })).toBeHidden();
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(game).toHaveAccessibleName(/Heart hopper filled/);
  expect(await game.getAttribute('aria-description')).toBe(score);
  await page.keyboard.down('Space');
  await page.keyboard.press('Escape');
  await expect(cart).toBeVisible();
  await expect(page.locator('#touch-controls')).toBeVisible();
  await page.keyboard.up('Space');
});

test('controller navigates Settings, restarts and leaves without carrying held controls into play', async ({ page }) => {
  await installTrailPilot(page);
  await page.goto('/?debug=1');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const press = async (index: number) => {
    await acknowledgeTrailNeutral(page);
    await page.evaluate(index => {
      (window as unknown as { trailPad: { buttons: { pressed: boolean }[] } }).trailPad.buttons[index].pressed = true;
    }, index);
  };
  await expect(button('Play')).toBeVisible();
  await press(4);
  await expect(button('Play this trail')).toBeFocused();
  await press(15);
  await expect(button('Quarry Run')).toHaveAttribute('aria-pressed', 'true');
  await press(4);
  await expect(button('Play')).toBeFocused();
  await press(13);
  await expect(button('Stickers')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(button('Play this trail')).toBeFocused();
  await press(9);
  await expect(button('Stickers')).toBeFocused();
  await press(12);
  await expect(button('Play')).toBeFocused();
  await press(2);
  await expect(button('PLAINS')).toBeVisible();
  await press(9);
  await expect(button('Sound')).toBeFocused();
  await press(13);
  await expect(button('Controller rumble')).toBeFocused();
  await press(0);
  await expect(button('Controller rumble')).toHaveAttribute('aria-pressed', 'false');
  await press(9);
  await expect(button('PLAINS')).toBeFocused();
  await press(15);
  await expect(button('QUARRY RUN')).toHaveAttribute('aria-pressed', 'true');
  await expect(button('QUARRY RUN')).toBeFocused();
  await press(0);
  await expect(button('Skip')).toBeFocused();
  await press(1);
  await expect(button('Pause')).toBeVisible();
  const standing = (await page.locator('#status').innerText()).match(/X -?\d+ Y -?\d+/)![0];
  await press(9);
  await expect(page.locator('#status')).toHaveText('Paused · Start to resume');
  await press(13);
  await expect(button('Start again')).toBeFocused();
  await press(0);
  await expect(button('Cancel')).toBeFocused();
  await press(15);
  await expect(button('Start again')).toBeFocused();
  await press(0);
  await expect(button('Pause')).toBeVisible();
  await releasedFrames(page);
  await expect(page.locator('#status')).toContainText(standing);
  await press(9);
  await expect(button('Resume')).toBeFocused();
  await press(12);
  await expect(button('Map')).toBeFocused();
  await press(0);
  await expect(button('Stay')).toBeFocused();
  await press(15);
  await expect(button('Leave')).toBeFocused();
  await press(0);
  await expect(button('QUARRY RUN')).toHaveAttribute('aria-pressed', 'true');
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

async function expectRaceResults(page: Page): Promise<void> {
  await expect(page.getByRole('button', { name: 'Top 10', exact: true })).toBeVisible({ timeout: 25_000 });
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Next trail', exact: true })).toHaveAttribute('data-selected', 'true');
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

async function openAdventure(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await page.getByRole('button', { name: 'Play', exact: true }).click({ timeout: 15000 });
  await expect(page.locator('#status')).toContainText('Map · PLAINS · Explore');
}

test('trail map supports keyboard, pointer and controller without repeated starts or skips', async ({ page }) => {
  await installTrailPilot(page);
  const rows = [{ initials: 'FOX', score: 3450, elapsedTenths: 301 }];
  await page.route('**/api/boards/plains', route => route.fulfill({ json: { weekly: rows, allTime: rows } }));
  await openAdventure(page, '/?debug=1');
  const canvas = page.locator('canvas');
  const status = page.locator('#status');
  const race = page.getByRole('button', { name: 'Race', exact: true });
  await page.keyboard.press('ArrowDown');
  await expect(race).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('l');
  await expect(page.getByRole('dialog')).toContainText('FOX');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.keyboard.press('ArrowUp');
  await expect(race).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('m');
  await page.keyboard.press('Escape');
  await expect(status).toContainText('Settings');
  await expect(page.getByRole('button', { name: 'Explore' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(status).toContainText('Map');
  await page.getByRole('button', { name: 'QUARRY RUN', exact: true }).click();
  await expect(status).toContainText('Map · QUARRY RUN · Explore');
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await page.evaluate(() => {
    const state = window as unknown as { trailPilot: { controller: boolean }; trailPad: { buttons: { pressed: boolean }[] } };
    state.trailPilot.controller = true; state.trailPad.buttons[14].pressed = true;
  });
  await expect(page.getByRole('button', { name: 'PLAINS', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => { (window as unknown as { trailPad: { buttons: { pressed: boolean }[] } }).trailPad.buttons[14].pressed = false; });
  // A held Space on a focused native control acts once and never also starts the selected trail.
  await page.getByRole('button', { name: 'Stickers', exact: true }).focus();
  await page.keyboard.down('Space');
  await expect(page.getByRole('button', { name: 'Back', exact: true })).toBeVisible();
  await page.waitForTimeout(200);
  await expect(status).not.toContainText('Playing');
  await page.keyboard.up('Space');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Explore', exact: true })).toBeVisible();
  await expect(status).toContainText('Map');
  await acknowledgeTrailNeutral(page);
  const press = (index: number) => page.evaluate(index => {
    (window as unknown as { trailPad: { buttons: { pressed: boolean }[] } }).trailPad.buttons[index].pressed = true;
  }, index);
  await press(13);
  await expect(race).toHaveAttribute('aria-pressed', 'true');
  await acknowledgeTrailNeutral(page);
  await press(5);
  await expect(page.getByRole('dialog')).toContainText('FOX');
  await acknowledgeTrailNeutral(page);
  await press(9);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await acknowledgeTrailNeutral(page);
  await press(0);
  await expect(status).toContainText('Travelling · PLAINS · Race');
  await releasedFrames(page);
  await expect(page.getByRole('button', { name: 'Skip', exact: true })).toBeVisible();
  await acknowledgeTrailNeutral(page);
  await press(0);
  await expect(status).toContainText('Playing · Race');
  await expect(status).toContainText('X 60');
  await acknowledgeTrailNeutral(page);
  await expect(canvas).toHaveAttribute('aria-label', 'Tiny Turbo Trails game');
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


test('keyboard and pointer settings, focus and held input at a small window size', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 240 });
  await openAdventure(page, '/?debug=1');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const sound = button('Sound'), rumble = button('Controller rumble');
  await button('Settings').click();
  await expect(sound).toBeFocused();
  await expect(page.getByRole('dialog', { name: 'Settings' })).toHaveAttribute('aria-description', /Space or Enter.*M for sound/);
  await expect(button('Start again')).toHaveCount(0);
  await expectClearViewport(page);
  await page.keyboard.down('Space');
  await page.keyboard.down('Space');
  await page.keyboard.up('Space');
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await expect(rumble).toHaveAttribute('aria-pressed', 'true');
  await rumble.click();
  await page.keyboard.press('m');
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await expect(rumble).toHaveAttribute('aria-pressed', 'false');
  await button('Done').click();
  await button('Explore').click();
  await expectClearViewport(page);
  await button('Skip').click();
  const pause = button('Pause');
  await expect(pause).toBeVisible();
  await expectClearViewport(page);
  const standing = (await page.locator('#status').innerText()).match(/X \d+ Y \d+/)![0];
  await pause.focus();
  await page.keyboard.down('Enter');
  await expect(button('Resume')).toBeFocused();
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(button('Resume')).toBeFocused();
  await page.keyboard.down('ArrowRight');
  await expect(button('Start again')).toBeFocused();
  await button('Resume').focus();
  await page.keyboard.down('Space');
  await expect(page.locator('#game')).toBeFocused();
  await page.keyboard.down('Space');
  await releasedFrames(page);
  await expect(page.locator('#status')).toContainText(standing);
  await page.keyboard.up('Space');
  await page.keyboard.up('ArrowRight');
});
