// Run from the repository root. As in scripts/prepare-trail-art.mjs,
// Chromium supplies the offline resampling and WebP encoder.
import { chromium } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';

const sources = await Promise.all(['window.png', 'sprites.png'].map(async name =>
  (await readFile(new URL(name, import.meta.url))).toString('base64')));
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const sheet = await page.evaluate(async sources => {
    const [room, props] = await Promise.all(sources.map(async source => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + source;
      await image.decode();
      return image;
    }));
    const canvas = document.createElement('canvas');
    canvas.width = 426; canvas.height = 336;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(room, 0, 0, 426, 240);
    ctx.drawImage(props, 36, 7, 922, 705, 0, 240, 124, 95);
    ctx.drawImage(props, 1049, 34, 370, 407, 128, 240, 36, 40);
    ctx.drawImage(props, 954, 524, 528, 184, 168, 240, 86, 30);
    // Each 32×28 bird cell shares the same left-facing head and beak anchor.
    for (const [index, x] of [40, 386, 739, 1129].entries()) {
      ctx.drawImage(props, x, 724, 336, 294, 256 + index * 32, 240, 32, 28);
    }
    return canvas.toDataURL('image/webp', 0.97).split(',')[1];
  }, sources);
  await writeFile('public/assets/timbers/treehouse/atlas.webp', Buffer.from(sheet, 'base64'));
} finally {
  await browser.close();
}
