// Offline packing at gameplay size. Sample the centres of the source pixels
// to keep the narrow dark outlines crisp against Sandy Cove's bright sea.
import { readFile, writeFile } from 'node:fs/promises';
import { decodePng, encodePng } from '../../../../scripts/spelling-stickers.mjs';

const source = decodePng(await readFile(new URL('sprites.png', import.meta.url)));
const width = 112, height = 56;
const data = new Uint8Array(width * height * 4);
function pack(sx, sy, sw, sh, dx, dy, w, h) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = sx + Math.floor((x + 0.5) * sw / w);
    const v = sy + Math.floor((y + 0.5) * sh / h);
    const from = (v * source.width + u) * 4;
    const to = ((dy + y) * width + dx + x) * 4;
    if (source.data[from + 3] < 128) continue;
    data.set(source.data.subarray(from, from + 3), to);
    data[to + 3] = 255;
  }
}

pack(51, 144, 669, 269, 0, 0, 72, 36);     // Castle
pack(810, 233, 684, 180, 0, 38, 64, 17);   // Sand pile and bucket
pack(281, 572, 206, 403, 74, 0, 16, 32);   // Spade
pack(1016, 595, 296, 362, 92, 0, 20, 24);  // Pennant
await writeFile(new URL('../../../../public/assets/cove/sandcastle.png', import.meta.url),
  encodePng({ width, height, data }));
