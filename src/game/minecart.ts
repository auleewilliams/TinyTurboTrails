import { Station } from './station';

export const HOPPERS = [{ x: 120, name: 'Star' }, { x: 306, name: 'Heart' }] as const;
export const ROLL_SECONDS = 0.58;
export const TIP_SECONDS = 0.78;

export class Minecart extends Station {
  readonly title = 'Minecart';
  phase: 'rolling' | 'aiming' | 'tipping' | 'filled' = 'rolling';
  age = 0;
  x = 213;
  private missed = false;

  get hopper(): typeof HOPPERS[number] | undefined {
    return HOPPERS.find(hopper => Math.abs(hopper.x - this.x) <= 46);
  }

  get message(): string {
    if (this.phase === 'filled') return this.hopper!.name + ' hopper filled!';
    if (this.phase === 'tipping') return 'Here they come!';
    if (this.phase === 'rolling') return 'Here comes the cart!';
    if (this.hopper) return this.hopper.name + ' hopper';
    return this.missed ? 'A little more to the side!' : 'Choose a hopper';
  }

  get action(): string { return this.phase === 'filled' ? 'Another load' : 'Tip'; }

  protected move(dx: number): void { this.point(this.x + dx * 18); }

  protected point(x: number): void {
    if (this.phase !== 'aiming') return;
    this.x = Math.max(HOPPERS[0].x, Math.min(HOPPERS[1].x, x));
    this.missed = false;
  }

  protected place(): void {
    if (this.phase === 'filled') {
      this.phase = 'rolling';
      this.x = 213;
    } else if (this.phase === 'aiming') {
      if (!this.hopper) { this.missed = true; return; }
      this.x = this.hopper.x;
      this.phase = 'tipping';
    } else return;
    this.age = 0;
  }

  protected tick(seconds: number): 'rattle' | void {
    const previous = this.age;
    this.age += seconds;
    if (this.phase === 'rolling' && this.age >= ROLL_SECONDS) this.phase = 'aiming';
    if (this.phase === 'tipping') {
      if (this.age >= TIP_SECONDS) this.phase = 'filled';
      if (previous < 0.34 && this.age >= 0.34) return 'rattle';
    }
  }
}
