import { loadFrostGround, type FrostGroundAssets } from './frost-ground';
import { loadQuarryFloor, type QuarryFloorAssets } from './quarry-floor';
import { loadQuarryRollout, type QuarryRolloutAssets } from './quarry-rollout';
import { loadQuarryPreviewPieces, type QuarryPreviewAssets } from './quarry-preview-pieces';
import { loadQuarryShelves, type QuarryShelvesAssets } from './quarry-shelves';
import type { PlainsContourAssets } from './plains-contour';
import { loadCoveMaterials, type CoveMaterialAssets } from './surface-materials';
import { validateScenery, type SceneryAssets, type SceneryManifest } from './scenery';
import { loadCoveTerrain, type CoveTerrainAssets } from './cove-terrain';
import { loadSiteTerrain, type SiteTerrainAssets } from './site-terrain';
import { loadTimbersTerrain, type TimbersTerrainAssets } from './timbers-terrain';
import { loadTimbersTree, type TimbersTreeAssets } from './timbers-tree';
import { loadFrostLedges, type FrostLedgeAssets } from './frost-ledges';

export const WORLD_ASSETS = [
  'terrain-flat', 'terrain-left', 'terrain-right', 'terrain-ramp',
  'stone', 'cave', 'tree', 'flowers', 'gem', 'spring', 'slime', 'checkpoint',
  'finish-arch', 'dust', 'hills', 'bush',
] as const;
export type WorldAsset = typeof WORLD_ASSETS[number];
export interface WorldManifest {
  image: string;
  scenery?: string;
  panorama?: string;
  terrainKit?: string;
  timbersKit?: string;
  timbersTree?: string;
  frostLedges?: string;
  frostGround?: string;
  surfaceKit?: string;
  siteTerrain?: string;
  plainsContour?: string;
  plainsContourSoil?: string;
  cellSize: number;
  assets: Record<WorldAsset, number>;
  anchors?: Partial<Record<WorldAsset, { x: number; y: number }>>;
  terrainTops?: Partial<Record<WorldAsset, { left: number; right: number }>>;
}
export interface WorldAssets { butterflies?: HTMLImageElement; minecart?: HTMLImageElement; crane?: HTMLImageElement; atlas: HTMLImageElement; manifest: WorldManifest; gems: HTMLImageElement; scenery?: SceneryAssets; materials?: HTMLImageElement; backdrops?: HTMLImageElement; panorama?: HTMLImageElement; slimes?: HTMLImageElement; coveTerrain?: CoveTerrainAssets; coveMaterials?: CoveMaterialAssets; sandcastle?: HTMLImageElement; castlePieces?: HTMLImageElement; siteTerrain?: SiteTerrainAssets; timbersTerrain?: TimbersTerrainAssets; timbersTree?: TimbersTreeAssets; treehouse?: HTMLImageElement; snowman?: HTMLImageElement; frostLedges?: FrostLedgeAssets; frostGround?: FrostGroundAssets; plainsContour?: PlainsContourAssets; quarryFloor?: QuarryFloorAssets; quarryShelves?: QuarryShelvesAssets; quarryRollout?: QuarryRolloutAssets; quarryPreview?: QuarryPreviewAssets }
export type WorldAssetMap = Readonly<Record<string, WorldAssets>>;

async function loadImage(url: string, label: string): Promise<HTMLImageElement> {
  const image = new Image();
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error(`Could not load ${label}`));
    image.src = url;
  });
  return image;
}

export async function loadWorldAssets(directory = 'plains'): Promise<WorldAssets> {
  const base = `${import.meta.env.BASE_URL}assets/${directory}/`;
  const response = await fetch(`${base}manifest.json`);
  if (!response.ok) throw new Error('Could not load world asset metadata');
  const manifest = await response.json() as WorldManifest;
  for (const asset of WORLD_ASSETS) {
    if (!Number.isInteger(manifest.assets?.[asset])) throw new Error(`Missing world asset: ${asset}`);
  }
  if (manifest.frostGround !== undefined && directory !== 'frost') throw new Error('Frost ground declared by another world');
  if (directory === 'frost' && manifest.frostGround !== 'ground-ice-v1/manifest.json') throw new Error('Missing required Frost ground declaration');
  if (manifest.frostLedges !== undefined && directory !== 'frost') throw new Error('Frost ledges declared by another world');
  if (directory === 'frost' && manifest.frostLedges !== 'ledge-trial-v1/manifest.json') throw new Error('Missing required Frost trial declaration');
  if (manifest.surfaceKit !== undefined && directory !== 'cove') throw new Error('Cove materials declared by another world');
  if (manifest.siteTerrain !== undefined && directory !== 'site') throw new Error('Sunset steel declared by another world');
  if (directory === 'site' && manifest.siteTerrain !== 'steel-v1/manifest.json') throw new Error('Missing required Sunset steel declaration');
  if (manifest.timbersKit !== undefined && directory !== 'timbers') throw new Error('Timbers terrain declared by another world');
  if (manifest.timbersTree !== undefined && directory !== 'timbers') throw new Error('Timbers tree declared by another world');
  if (directory === 'timbers' && manifest.timbersTree !== 'tree-v1/manifest.json') throw new Error('Missing required Timbers tree declaration');
  if (directory === 'timbers' && manifest.timbersKit !== 'terrain-kit-v1/manifest.json') throw new Error('Missing required Timbers terrain declaration');
  if (manifest.plainsContour !== undefined && (directory !== 'plains' || manifest.plainsContour !== 'contour-prototype-v1/grass.png')) throw new Error('Invalid Plains contour declaration');
  if (manifest.plainsContourSoil !== undefined && (directory !== 'plains' || !manifest.plainsContour || manifest.plainsContourSoil !== 'contour-prototype-v1/soil.png')) throw new Error('Invalid Plains contour soil declaration');
  const plainsContourImage = manifest.plainsContour ? await loadImage(`${base}${manifest.plainsContour}`, 'Plains contour grass') : undefined;
  if (plainsContourImage && (plainsContourImage.naturalWidth !== 80 || plainsContourImage.naturalHeight !== 16)) throw new Error('Invalid Plains contour image dimensions');
  const soil = manifest.plainsContourSoil ? await loadImage(`${base}${manifest.plainsContourSoil}`, 'Plains contour soil') : undefined;
  if (soil && (soil.naturalWidth !== 64 || soil.naturalHeight !== 64)) throw new Error('Invalid Plains contour soil image dimensions');
  const plainsContour = plainsContourImage ? { image: plainsContourImage, soil } : undefined;
  const atlas = await loadImage(`${base}${manifest.image}`, 'world atlas');
  const [{ materials, backdrops, slimes, gems }, panorama, butterflies, coveTerrain, coveMaterials, sandcastle, castlePieces, siteTerrain, crane, timbersTerrain, timbersTree, treehouse, snowman, frostLedges, frostGround] = await Promise.all([
    loadPresentation(),
    manifest.panorama ? loadImage(`${base}${manifest.panorama}`, 'trail panorama') : undefined,
    directory === 'plains' ? loadImage(`${base}butterflies.png`, 'Plains butterflies') : undefined,
    loadCoveTerrain(base, manifest.terrainKit),
    loadCoveMaterials(base, manifest.surfaceKit),
    directory === 'cove' ? loadImage(`${base}sandcastle.png`, 'Sandy Cove sandcastle') : undefined,
    directory === 'cove' ? loadImage(`${base}castle-pieces.png`, 'Sandy Cove castle pieces') : undefined,
    loadSiteTerrain(base, manifest.siteTerrain),
    directory === 'site' ? loadImage(`${base}yard-crane.png`, 'Sunset yard crane') : undefined,
    loadTimbersTerrain(base, manifest.timbersKit),
    loadTimbersTree(base, manifest.timbersTree),
    directory === 'timbers' ? loadImage(`${base}treehouse/atlas.webp`, 'Timbers treehouse') : undefined,
    directory === 'frost' ? loadImage(`${base}snowman.png`, 'Frost Ridge snowman') : undefined,
    loadFrostLedges(base, manifest.frostLedges),
    loadFrostGround(base, manifest.frostGround),
  ]);
  if (!manifest.scenery) return { atlas, manifest, materials, backdrops, panorama, butterflies, slimes, gems, coveTerrain, coveMaterials, sandcastle, castlePieces, siteTerrain, crane, timbersTerrain, timbersTree, treehouse, snowman, frostLedges, frostGround, plainsContour };
  const sceneryUrl = `${base}${manifest.scenery}`;
  const sceneryResponse = await fetch(sceneryUrl);
  if (!sceneryResponse.ok) throw new Error('Could not load scenery metadata');
  const sceneryManifest = await sceneryResponse.json() as SceneryManifest;
  validateScenery(sceneryManifest);
  const sceneryBase = sceneryUrl.slice(0, sceneryUrl.lastIndexOf('/') + 1);
  const [background, foreground] = await Promise.all([
    loadImage(`${sceneryBase}${sceneryManifest.background.image}`, 'scenery background'),
    loadImage(`${sceneryBase}${sceneryManifest.foreground.image}`, 'scenery foreground'),
  ]);
  return { atlas, manifest, materials, backdrops, panorama, butterflies, slimes, gems, coveTerrain, coveMaterials, sandcastle, castlePieces, siteTerrain, crane, timbersTerrain, timbersTree, treehouse, snowman, frostLedges, frostGround, plainsContour, scenery: { background, foreground, manifest: sceneryManifest } };
}

let presentation: Promise<Pick<WorldAssets, 'materials' | 'backdrops' | 'slimes' | 'gems'>> | undefined;
function loadPresentation(): Promise<Pick<WorldAssets, 'materials' | 'backdrops' | 'slimes' | 'gems'>> {
  const optional = (url: string, label: string): Promise<HTMLImageElement | undefined> =>
    loadImage(url, label).catch(() => undefined);
  return presentation ??= Promise.all([
    optional(`${import.meta.env.BASE_URL}assets/trails/materials.png`, 'terrain materials'),
    optional(`${import.meta.env.BASE_URL}assets/trails/backdrops.webp`, 'trail backdrops'),
    loadImage(`${import.meta.env.BASE_URL}assets/slimes/slimes.png`, 'slime atlas'),
    loadImage(`${import.meta.env.BASE_URL}assets/gems/gems.png`, 'gem atlas'),
  ]).then(([materials, backdrops, slimes, gems]) => ({ materials, backdrops, slimes, gems }))
    .catch((error: unknown) => { presentation = undefined; throw error; });
}

export async function loadWorldAssetMap(directories: readonly string[]): Promise<WorldAssetMap> {
  const unique = [...new Set(directories)];
  const loaded = await Promise.all(unique.map(loadWorldAssets));
  const minecart = unique.includes('plains') ? await loadImage(`${import.meta.env.BASE_URL}assets/quarry/minecart.png`, 'Quarry minecart') : undefined;
  const quarryShelves = unique.includes('plains') ? await loadQuarryShelves(`${import.meta.env.BASE_URL}assets/quarry/`) : undefined;
  const quarryPreview = unique.includes('plains') ? await loadQuarryPreviewPieces(`${import.meta.env.BASE_URL}assets/quarry/`) : undefined;
  const quarryRollout = unique.includes('plains') ? await loadQuarryRollout(`${import.meta.env.BASE_URL}assets/quarry/`) : undefined;
  const quarryFloor = unique.includes('plains') ? await loadQuarryFloor(`${import.meta.env.BASE_URL}assets/quarry/`) : undefined;
  return Object.fromEntries(unique.map((directory, index) => [directory, directory === 'plains' ? { ...loaded[index], minecart, quarryShelves, quarryPreview, quarryRollout, quarryFloor } : loaded[index]]));
}
