import { Station } from './station';

export const SCOOP_SECONDS = 0.32;
export const RISE_SECONDS = 0.24;
export const WALL_SPOTS = [96, 153, 210] as const;
export const CASTLE_PIECES = [
  { name: 'Turret', kind: 'tower' },
  { name: 'Fan shell', kind: 'shell' },
  { name: 'Spiral shell', kind: 'shell' },
  { name: 'Forked flag', kind: 'flag' },
  { name: 'Triangle flag', kind: 'flag' },
  { name: 'Star flag', kind: 'flag' },
] as const;

export interface CastlePart { piece: number; spot: number }

/** One wall, three places to build. A flag and a shell can share a turret. */
export class Sandcastle {
  parts: CastlePart[] = [];
  private history: CastlePart[][] = [];

  get canUndo(): boolean { return this.history.length > 0; }

  at(spot: number, kind: typeof CASTLE_PIECES[number]['kind']): CastlePart | undefined {
    return this.parts.find(p => p.spot === spot && CASTLE_PIECES[p.piece].kind === kind);
  }

  place(spot: number, piece: number): void {
    const old = this.at(spot, CASTLE_PIECES[piece].kind);
    if (old?.piece === piece) return;
    // Remember replacements as well as additions, with bounded history for long visits.
    this.history.push(this.parts);
    if (this.history.length > 24) this.history.shift();
    this.parts = [...this.parts.filter(p => p !== old), { spot, piece }];
  }

  undo(): void {
    this.parts = this.history.pop() ?? this.parts;
  }
}

const SIDES = ['Left', 'Middle', 'Right'];

export class CastleBuilder extends Station {
  readonly title = 'Sandcastle';
  readonly action = 'Place';
  protected readonly repeatInterval = 0.24;
  age: number;
  piece = 0;
  x = 38;
  private missed = false;

  constructor(readonly castle: Sandcastle, scoop: boolean) {
    super();
    this.age = scoop ? 0 : SCOOP_SECONDS + RISE_SECONDS;
  }

  get busy(): boolean { return this.age < SCOOP_SECONDS + RISE_SECONDS; }
  get showUndo(): boolean { return this.ready && this.castle.canUndo; }
  get spot(): number { return WALL_SPOTS.findIndex(x => Math.abs(x - this.x) <= 30); }
  get placed(): boolean { return this.castle.at(this.spot, CASTLE_PIECES[this.piece].kind)?.piece === this.piece; }

  get message(): string {
    if (this.busy) return 'Building the wall!';
    if (this.missed) return 'Aim for a gold mark';
    const name = CASTLE_PIECES[this.piece].name;
    if (this.placed) return name + ' placed!';
    return this.spot < 0 ? 'Aim the ' + name.toLowerCase() : SIDES[this.spot] + ' · ' + name;
  }

  get details(): string {
    const parts = this.castle.parts.map(p => SIDES[p.spot] + ' ' + CASTLE_PIECES[p.piece].name);
    return (parts.join(', ') || 'Plain wall') + '. Up to choose a piece. Down to undo. ';
  }

  choose(index: number): void {
    if (!this.ready) return;
    this.piece = index;
    this.missed = false;
  }

  undo(): void {
    if (!this.showUndo) return;
    this.castle.undo();
    this.missed = false;
  }

  protected move(dx: number, dy: number): void {
    if (dy > 0) this.undo();
    else if (dy < 0) this.choose((this.piece + 1) % CASTLE_PIECES.length);
    else {
      const from = this.spot >= 0 ? this.spot : this.x < WALL_SPOTS[0] ? -1 : WALL_SPOTS.length;
      this.point(WALL_SPOTS[Math.max(0, Math.min(WALL_SPOTS.length - 1, from + dx))]);
    }
  }

  protected point(x: number): void {
    this.x = Math.round(Math.max(31, Math.min(262, x)));
    this.missed = false;
  }

  protected place(): void {
    if (this.busy) return;
    if (this.spot < 0) { this.missed = true; return; }
    this.castle.place(this.spot, this.piece);
  }

  protected tick(seconds: number): void { this.age += seconds; }
}
