export type ScreenState = 'title' | 'map' | 'loading' | 'playing' | 'paused' | 'finish' | 'error';

export class ScreenController {
  state: ScreenState = 'title';
  gems = 0;
  error = '';

  openMap(): void { if (this.state === 'title') this.state = 'map'; }
  start(): void { if (this.state === 'map' || this.state === 'error') this.state = 'loading'; }
  loaded(): void { if (this.state === 'loading') this.state = 'playing'; }
  fail(message: string): void { this.error = message; this.state = 'error'; }
  retry(): void { if (this.state === 'error') { this.error = ''; this.state = 'loading'; } }
  pause(): void { if (this.state === 'playing') this.state = 'paused'; }
  resume(): void { if (this.state === 'paused') this.state = 'playing'; }
  complete(gems: number): void { if (this.state === 'playing') { this.gems = gems; this.state = 'finish'; } }
  retrace(): void { if (this.state === 'finish') this.state = 'playing'; }
  replay(): void { if (this.state === 'finish') { this.gems = 0; this.state = 'map'; } }
  leave(): void { if (this.state === 'playing') { this.gems = 0; this.state = 'map'; } }
  update(step: () => void): void { if (this.state === 'playing') step(); }
}
