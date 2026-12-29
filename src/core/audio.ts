import type { MusicId } from './music';

export type SoundEffect = 'footstep' | 'landing' | 'jump' | 'gem' | 'sweep' | 'star' |
  'spring' | 'cushion' | 'bell' | 'sandcastle' | 'rattle' | 'squash' | 'damage' | 'checkpoint' | 'complete' | 'record';

/** All methods remain safe if audio is unavailable. */
export interface GameAudio {
  unlock(): Promise<void>;
  setMuted(muted: boolean): void;
  setSuspended(suspended: boolean): void;
  startMusic(track?: MusicId): void;
  play(effect: SoundEffect, semitones?: number): void;
  /** Join the optional effects mix at the current on-screen time. */
  syncBusRide?(seconds: number): void;
  stop(): void;
  dispose(): void;
}

export class SilentAudio implements GameAudio {
  async unlock(): Promise<void> {}
  setMuted(_muted: boolean): void {}
  setSuspended(_suspended: boolean): void {}
  startMusic(_track?: MusicId): void {}
  play(_effect: SoundEffect, _semitones?: number): void {}
  stop(): void {}
  dispose(): void {}
}
