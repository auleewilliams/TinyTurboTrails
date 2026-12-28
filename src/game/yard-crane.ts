import { Station } from './station';

export const BLOCKS = [
  { x: 39, name: 'Dot' }, { x: 100, name: 'Stripes' }, { x: 161, name: 'Triangle' },
] as const;
export const BASES = [258, 364] as const;
export const HOIST_SECONDS = 0.55;
export interface Placement { block: number; base: number }

/** Only confirmed placements belong to the run. The visit owns the hook and loose block. */
export class YardCrane extends Station {
  readonly title = 'Yard crane';
  x = 205;
  load?: number;
  phase: 'pick' | 'lifting' | 'carry' | 'lowering' = 'pick';
  age = 0;
  private missed = false;

  constructor(readonly placed: Placement[]) { super(); }

  get complete(): boolean {
    return this.placed.length === BLOCKS.length && this.placed.every(p => p.base === this.placed[0].base);
  }

  get block(): number {
    return BLOCKS.findIndex((block, i) => Math.abs(this.x - block.x) <= 30 && !this.placed.some(p => p.block === i));
  }

  get base(): number { return BASES.findIndex(x => Math.abs(x - this.x) <= 43); }
  get canUndo(): boolean { return this.ready && (this.load !== undefined || this.placed.length > 0); }

  get showUndo(): boolean { return this.canUndo && this.action !== 'Undo'; }
  get busy(): boolean { return this.phase === 'lifting' || this.phase === 'lowering'; }

  get details(): string {
    const towers = BASES.map((_, base) => {
      const blocks = this.placed.filter(p => p.base === base).map(p => BLOCKS[p.block].name);
      return (base === 0 ? 'Left' : 'Right') + ' base ' + (blocks.join(', ') || 'empty');
    });
    return towers.join('. ') + '. Down to undo. ';
  }

  get message(): string {
    if (this.phase === 'lifting') return 'Lifting!';
    if (this.phase === 'lowering') return 'Lowering!';
    if (this.complete) return 'Tower complete!';
    if (this.placed.length === BLOCKS.length) return 'Undo to stack all three';
    if (this.phase === 'carry') {
      if (this.base !== -1) return this.base === 0 ? 'Left base' : 'Right base';
      return this.missed ? 'Try a little closer!' : 'Aim for a base';
    }
    if (this.block !== -1) return BLOCKS[this.block].name + ' block';
    return this.missed ? 'Aim above a block' : 'Choose a block';
  }

  get action(): string {
    if (this.busy) return 'Moving';
    if (this.complete) return 'New tower';
    if (this.placed.length === BLOCKS.length) return 'Undo';
    return this.phase === 'carry' ? 'Place' : 'Pick up';
  }

  protected move(dx: number, dy: number): void {
    if (dx) this.point(this.x + dx * 16);
    else if (dy > 0) this.undo();
  }

  protected point(x: number): void {
    if (this.busy || this.placed.length === BLOCKS.length) return;
    this.x = Math.max(BLOCKS[0].x, Math.min(BASES[1], Math.round(x)));
    this.missed = false;
  }

  protected place(): void {
    if (this.phase === 'pick') {
      if (this.complete) { this.placed.length = 0; this.x = 205; return; }
      if (this.placed.length === BLOCKS.length) return this.undo();
      if (this.block === -1) { this.missed = true; return; }
      this.load = this.block;
      this.x = BLOCKS[this.load].x;
      this.phase = 'lifting';
    } else if (this.phase === 'carry') {
      if (this.base === -1) { this.missed = true; return; }
      this.placed.push({ block: this.load!, base: this.base });
      this.x = BASES[this.base];
      this.load = undefined;
      this.phase = 'lowering';
    } else return;
    this.age = 0;
    this.missed = false;
  }

  undo(): void {
    if (!this.canUndo) return;
    if (this.load === undefined) this.placed.pop();
    this.load = undefined;
    this.phase = 'pick';
    this.missed = false;
  }

  protected tick(seconds: number): 'landing' | void {
    this.age += seconds;
    if (this.age < HOIST_SECONDS) return;
    if (this.phase === 'lifting') this.phase = 'carry';
    if (this.phase === 'lowering') {
      this.phase = 'pick';
      return 'landing';
    }
  }
}
