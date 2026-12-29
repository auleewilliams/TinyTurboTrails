import type { SoundEffect } from './audio';

export type Tone = readonly [frequency: number, duration: number, type: OscillatorType, endFrequency?: number];
export interface EffectScore { readonly tones: readonly Tone[]; readonly volume: number }

/** Original oscillator scores, also used by the offline listening samples. */
export const EFFECTS: Readonly<Record<SoundEffect, EffectScore>> = {
  footstep: { tones: [[180, 0.035, 'triangle', 70]], volume: 0.045 },
  landing: { tones: [[110, 0.095, 'sine', 45]], volume: 0.075 },
  jump: { tones: [[260, 0.12, 'square', 620]], volume: 0.48 },
  gem: { tones: [[1047, 0.07, 'sine'], [1568, 0.13, 'sine']], volume: 0.48 },
  sweep: { tones: [[760, 0.085, 'triangle', 1460], [1610, 0.06, 'sine', 1790], [2070, 0.16, 'sine']], volume: 0.33 },
  star: { tones: [[660, 0.07, 'triangle'], [1320, 0.08, 'sine'], [990, 0.09, 'triangle'], [1980, 0.28, 'sine']], volume: 0.36 },
  spring: { tones: [[130, 0.22, 'triangle', 1100]], volume: 0.48 },
  cushion: { tones: [[155, 0.15, 'triangle', 470]], volume: 0.22 },
  bell: { tones: [[1568, 0.055, 'sine'], [784, 0.72, 'sine']], volume: 0.32 },
  sandcastle: { tones: [[180, 0.13, 'triangle', 75], [240, 0.16, 'triangle', 440], [659, 0.12, 'sine'], [880, 0.26, 'sine']], volume: 0.22 },
  rattle: { tones: [[280, 0.045, 'triangle', 75], [155, 0.075, 'sine', 57],
    [360, 0.05, 'triangle', 110], [220, 0.08, 'triangle', 60]], volume: 0.14 },
  squash: { tones: [[230, 0.09, 'sine', 65], [130, 0.045, 'triangle', 200]], volume: 0.12 },
  damage: { tones: [[170, 0.12, 'sawtooth', 55], [95, 0.13, 'square', 35]], volume: 0.48 },
  checkpoint: { tones: [[523, 0.1, 'triangle'], [659, 0.1, 'triangle'], [784, 0.22, 'triangle']], volume: 0.48 },
  record: { tones: [[740, 0.09, 'triangle', 1175], [1480, 0.08, 'sine'], [1976, 0.31, 'sine']], volume: 0.34 },
  complete: { tones: [[523, 0.1, 'square'], [659, 0.1, 'square'], [784, 0.1, 'square'], [1047, 0.34, 'triangle']], volume: 0.48 },
};
