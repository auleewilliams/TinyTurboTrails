import type { InputFrame } from './input';

export interface Scene {
  enter(): void;
  exit(): void;
  update(seconds: number, input: InputFrame): void;
  render(context: CanvasRenderingContext2D, backgroundOnly?: boolean): void;
}

export class SceneHost {
  private current: Scene | undefined;

  constructor(private readonly stopAudio: () => void) {}

  get activeScene(): Scene | undefined { return this.current; }

  change(next: Scene): void {
    this.current?.exit();
    this.stopAudio();
    this.current = next;
    next.enter();
  }

  update(seconds: number, input: InputFrame): void {
    this.current?.update(seconds, input);
  }

  render(context: CanvasRenderingContext2D, backgroundOnly = false): void {
    this.current?.render(context, backgroundOnly);
  }

  dispose(): void {
    this.current?.exit();
    this.current = undefined;
    this.stopAudio();
  }
}
