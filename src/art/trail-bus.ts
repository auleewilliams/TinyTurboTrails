import { loadImage } from './henry';

export interface TrailBusAssets {
  bus: HTMLImageElement;
  roads: HTMLImageElement;
}

export async function loadTrailBus(): Promise<TrailBusAssets> {
  const base = `${import.meta.env.BASE_URL}assets/trail-bus/`;
  const [bus, roads] = await Promise.all([loadImage(base + 'bus.png'), loadImage(base + 'roads.webp')]);
  if (bus.naturalWidth !== 209 || bus.naturalHeight !== 141 || roads.naturalWidth !== 1172 || roads.naturalHeight !== 1080) {
    throw new Error('Invalid trail bus artwork dimensions');
  }
  return { bus, roads };
}
