// Offline packing only. Each source crop and destination are [x, y, width, height].
import { chromium } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';

const base = new URL(process.argv[2] + '/', import.meta.url);
const sheet = JSON.parse(await readFile(new URL('sheet.json', base), 'utf8'));
const sources = {};
for (const name of new Set(['original.png', ...Object.values(sheet.sources ?? {})])) {
  sources[name] = (await readFile(new URL(name, base))).toString('base64');
}
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const packed = await page.evaluate(async ({ sources, sheet }) => {
    const images = {};
    for (const [name, data] of Object.entries(sources)) {
      const image = new Image();
      image.src = 'data:image/png;base64,' + data;
      await image.decode();
      images[name] = image;
    }
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = sheet.size;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    for (const [name, crop] of Object.entries(sheet.sprites)) {
      ctx.drawImage(images[sheet.sources?.[name] ?? 'original.png'], ...crop);
    }
    const format = sheet.output.endsWith('.webp') ? 'image/webp' : 'image/png';
    return canvas.toDataURL(format, 0.94).split(',')[1];
  }, { sources, sheet });
  await writeFile(sheet.output, Buffer.from(packed, 'base64'));
} finally {
  await browser.close();
}
