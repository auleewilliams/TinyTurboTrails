// Offline only. Bake the approved 426 × 240 ride's scenery once for all departure/arrival pairs.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const original = 'assets/source/trail-bus';
const assets = 'public/assets';
const sources = {
  bus: `${original}/country-bus.png`,
  shelters: `${original}/trail-shelters.png`,
  trees: `${original}/roadside-details.png`,
  soil: `${assets}/plains/contour-prototype-v1/soil.png`,
  turf: `${assets}/plains/contour-prototype-v1/grass.png`,
  bushes: `${assets}/plains/scenery/foreground.png`,
  rock: `${assets}/quarry/floor-v1/floor-820.png`,
  pine: `${assets}/timbers/terrain-kit-v1/ground.png`,
  beam: `${assets}/site/steel-v1/site-high-deck.png`,
  ice: `${assets}/frost/ground-ice-v1/terrain.png`,
  sand: `${assets}/cove/terrain-kit/atlas.png`,
};
for (const name of ['plains', 'timbers', 'site', 'frost', 'cove']) sources[name] = `${assets}/${name}/environment.png`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const images = await Promise.all(Object.entries(sources).map(async ([key, file]) => [key, await readFile(file, 'base64')]));
  const result = await page.evaluate(prepare, images);
  await mkdir(`${assets}/trail-bus`, { recursive: true });
  for (const [key, data] of Object.entries(result)) {
    await writeFile(`${assets}/trail-bus/${key}.${key === 'bus' ? 'png' : 'webp'}`, Buffer.from(data.split(',')[1], 'base64'));
  }
} finally {
  await browser.close();
}

async function prepare(images) {
  const art = {};
  await Promise.all(images.map(async ([key, encoded]) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + encoded;
    await image.decode();
    art[key] = image;
  }));
  const round = Math.round;
  function sheet(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return ctx;
  }
  // Downsample to an intermediate integer scale, then pick crisp pixel centres.
  function sprite(image, rect, width, height) {
    const scale = width < 60 ? 3 : 2;
    const source = sheet(width * scale, height * scale);
    source.imageSmoothingEnabled = true;
    source.imageSmoothingQuality = 'high';
    source.drawImage(image, ...rect, 0, 0, width * scale, height * scale);
    const out = sheet(width, height);
    out.drawImage(source.canvas, 0, 0, width, height);
    return out.canvas;
  }
  function paint(ctx, color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function shadow(ctx, x, y, radius, height, color) {
    for (let dy = -height; dy <= height; dy++) {
      const w = round(radius * Math.sqrt(1 - (dy / (height + 0.45)) ** 2));
      paint(ctx, color, x - w, y + dy, w * 2 + 1, 1);
    }
  }
  const bus = sheet(209, 141);
  const body = [54, 47, 1637, 830];
  shadow(bus, 104, 106, 97, 3, '#6e412b69');
  shadow(bus, 104, 105, 73, 2, '#59332688');
  bus.drawImage(sprite(art.bus, body, 209, 106), 0, 0);
  shadow(bus, 27, 138, 23, 2, '#49312388');
  bus.drawImage(sprite(art.bus, body, 54, 27), 0, 111);
  shadow(bus, 62, 139, 7, 1, '#18251b65');
  bus.drawImage(sprite(art.shelters, [391, 273, 103, 218], 15, 31), 55, 109);

  // Static elements have one row per trail. The overlap makes any two halves meet smoothly.
  const width = 1144, height = 180, split = 565, feather = 14;
  const roads = sheet(width + 2 * feather, 6 * height);
  const stops = [[18, 111, 479, 383], [508, 126, 498, 368], [1010, 95, 512, 399],
    [18, 589, 479, 352], [499, 542, 506, 401], [1013, 577, 509, 366]];
  const trees = [[17, 32, 469, 451], [523, 126, 471, 356], [1073, 6, 424, 484],
    [27, 725, 443, 258], [537, 536, 448, 452], [1070, 531, 445, 454]];
  const edges = [
    ['#699d36', '#bdd962', '#51813b'], ['#a98250', '#face83', '#926642'], ['#804a2d', '#d89742', '#542e29'],
    ['#946047', '#efaa56', '#5d3e38'], ['#8fafcd', '#f2faff', '#718eb1'], ['#d6953e', '#ffdf8a', '#ba7d37'],
  ];
  const kerbs = [
    ['#efca83', '#8f582e', '#bc7641', '#f9df98'], ['#c8bbc0', '#614f55', '#857380', '#eee2cd'],
    ['#e9aa61', '#6a382b', '#b36c37', '#ffe6aa'], ['#ffcd57', '#602f25', '#9b5226', '#ffe19d'],
    ['#e6f8ff', '#546c88', '#96bada', '#fff'], ['#ffe1a3', '#98542e', '#cb8745', '#fff0c1'],
  ];
  function noise(n, seed) {
    let v = (n + 1) * 8191 + 31 * seed + 22758;
    v = Math.imul(v ^ v >>> 13, 0x85ebca6b);
    v = Math.imul(v ^ v >>> 16, 0xc2b2ae35);
    return ((v ^ v >>> 16) >>> 0) / 4294967296;
  }
  for (const [i, rect] of stops.entries()) {
    const ctx = sheet(width, height);
    ctx.translate(0, -60);
    const fill = (...args) => paint(ctx, ...args);
    function tree(x, size, mirror = false) {
      const crop = trees[i], h = round(size * [1, 0.7, 1.13, 0.56, 1, 1][i]);
      const w = round(h * crop[2] / crop[3]);
      ctx.save();
      ctx.translate(x, 186);
      if (mirror) ctx.scale(-1, 1);
      ctx.drawImage(sprite(art.trees, crop, w, h), -round(w / 2), -h);
      ctx.restore();
    }
    tree(-3, 101, true); tree(149, 63); tree(257, 91, true); tree(389, 108);
    tree(730, i === 2 ? 77 : 89, true); tree(1060, 103);
    // Small foreground details use the same flowers, rocks and signs as the trails.
    const details = [
      [[art.bushes, 5], [art.bushes, 7], [art.bushes, 4], [art.bushes, 5], [art.bushes, 4], [art.bushes, 6]],
      [[art.plains, 4, 43], [art.plains, 5], [art.plains, 5], [art.plains, 4, 43], [art.plains, 4, 43], [art.plains, 4, 43]],
      [15, 7, 15, 15, 7, 15].map(id => [art.timbers, id]),
      [7, 6, 7, 7, 7, 7].map(id => [art.site, id]),
      [7, 15, 15, 7, 15, 7].map(id => [art.frost, id]),
      [7, 4, 7, 7, 7, 4].map(id => [art.cove, id, id === 7 ? 43 : 44]),
    ][i];
    const flowers = [[18, 205, 68, 42], [104, 195, 75, 54], [196, 200, 81, 49], [296, 198, 79, 51]];
    for (const [j, [image, id, anchor = 44]] of details.entries()) {
      const x = [58, 204, 436, 695, 1016, 1133][j], h = [30, 31, 34, 31, 30, 27][j];
      const crop = i ? [id % 4 * 48, Math.floor(id / 4) * 48, 48, 48] : flowers[id - 4];
      const w = round(h * crop[2] / crop[3]);
      ctx.drawImage(image, ...crop, round(x - w / 2), round(184 - h * (i ? anchor / 48 : 1)), w, h);
    }

    const [base, light, dark] = edges[i];
    fill(base, 0, 182, width, 7); fill(light, 0, 181, width, 3);
    for (let x = 0; x < width; x += 4) {
      const r = noise(x / 4, 6);
      fill(light, x, 182 - round(r * 2), 2 + round(r * 5), 2);
      fill(dark, x + 1, 185 + round(r * 2), 1 + round(noise(x / 4, 3) * 4), 1);
      if (r < 0.25) fill(light, x, 178, 1, 3);
    }
    for (let x = 0; x < width; x += [64, 820, 780, 210, 440, 64][i]) {
      if (i === 0) ctx.drawImage(art.soil, x, 206);
      if (i === 1) ctx.drawImage(art.rock, x, 206);
      if (i === 2) ctx.drawImage(art.pine, x, 206);
      if (i === 3) {
        ctx.drawImage(art.soil, 0, 0, 64, 64, x, 206, 210, 55);
        ctx.drawImage(art.beam, x, 206);
        ctx.drawImage(art.beam, x, 223);
      }
      if (i === 4) ctx.drawImage(art.ice, x, 206);
      if (i === 5) {
        ctx.drawImage(art.sand, 2, 30, 64, 64, x, 206, 64, 64);
        ctx.drawImage(art.sand, 2, 2, 64, 16, x, 206, 64, 16);
      }
    }
    if (i === 0) for (let x = 0; x < width; x += 80) ctx.drawImage(art.turf, x, 203);
    if (i === 2) for (let x = 0; x < width; x += 64) ctx.drawImage(art.turf, 0, 0, 64, 8, x, 203, 64, 8);

    fill('#eaba71', 0, 186, width, 22); fill('#d59958', 0, 187, width, 3);
    fill('#f5cb81', 0, 190, width, 2); fill('#f1bf77', 0, 193, width, 5);
    fill('#ffdb91', 0, 199, width, 3); fill('#ca854a', 0, 204, width, 2);
    for (let x = -14; x < width; x += 7) {
      const j = x / 7;
      for (let k = 0; k < 3; k++) {
        const v = noise(j, k + 19), y = 188 + Math.floor(noise(j, k + 4) * 17);
        fill(v > 0.5 ? '#ffe09c' : '#c582457a', x + 2 * k, y, Math.ceil(v * 6), 1);
        if (k === 0 && v < 0.23) fill('#b37244', x, y - 1, 2, 1);
      }
      const r = noise(j, 7);
      fill(r < 0.4 ? '#f5cb81' : '#d69a51', x, 191, 2 + round(12 * r), 1);
      fill(r < 0.7 ? '#d99452' : '#efbb72', x + 1, 198, 3 + round(12 * r), 1);
    }
    const shelter = sprite(art.shelters, rect, 120, round(120 * rect[3] / rect[2]));
    shadow(ctx, 924, 185, 56, 2, '#2c191948');
    ctx.drawImage(shelter, 870, 186 - shelter.height);
    const [slab, rim, face, highlight] = kerbs[i];
    fill(rim, 806, 204, 241, 11); fill(rim, 804, 206, 245, 7);
    for (let j = 0; j < 10; j++) {
      const x = 806 + j * 24;
      fill(slab, x, 205, 23, 6); fill(highlight, x, 205, 23, 1);
      fill(face, x + 1, 211, 22, 3); fill(highlight, x, 210, 23, 1);
      fill(face, x + round(1 + noise(j, 16) * 17), 207, 3, 1);
    }
    const cut = split + feather;
    roads.drawImage(ctx.canvas, 0, 0, cut, height, 0, i * height, cut, height);
    const fade = ctx.createLinearGradient(split - feather, 0, cut, 0);
    fade.addColorStop(0, '#ffffff00'); fade.addColorStop(0.24, '#ffffff28');
    fade.addColorStop(0.74, '#ffffffd8'); fade.addColorStop(1, '#ffffff');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = fade;
    ctx.fillRect(0, 60, width, height);
    roads.drawImage(ctx.canvas, split - feather, 0, width - split + feather, height,
      cut, i * height, width - split + feather, height);
  }
  return { bus: bus.canvas.toDataURL(), roads: roads.canvas.toDataURL('image/webp', 1) };
}
