// Offline packing only. Each source crop and destination are [x, y, width, height].
import { chromium } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';

const base = new URL(process.argv[2] + '/', import.meta.url);
const sheet = JSON.parse(await readFile(new URL('sheet.json', base), 'utf8'));
const source = (await readFile(new URL('original.png', base))).toString('base64');
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const png = await page.evaluate(async ({ source, sheet }) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + source;
    await image.decode();
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = sheet.size;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    for (const crop of Object.values(sheet.sprites)) ctx.drawImage(image, ...crop);
    return canvas.toDataURL().split(',')[1];
  }, { source, sheet });
  await writeFile(sheet.output, Buffer.from(png, 'base64'));
} finally {
  await browser.close();
}
