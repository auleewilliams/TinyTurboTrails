import type { AdventureScene } from './adventure-scene';
import type { InputSource } from '../core/input';
import type { PauseMenu } from './pause-menu';

const MENU_STEPS: Readonly<Record<string, number>> = {
  ArrowUp: -1, ArrowLeft: -1, KeyA: -1, ArrowDown: 1, ArrowRight: 1, KeyD: 1,
};

/** Native buttons mirror Canvas hit areas, providing tab/Enter and accessible names. */
export class MenuOverlay {
  private readonly element = document.createElement('nav');
  private signature = '';
  private menuScene?: AdventureScene;

  // Handle short taps in order, even if keyup and another keydown precede the next frame.
  private onMenuKey = (event: KeyboardEvent): void => {
    const scene = this.menuScene;
    if (!scene || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    if (event.target !== document.body && event.target !== this.canvas && !this.element.contains(event.target as Node)) return;
    const step = MENU_STEPS[event.code];
    if (!step && event.code !== 'Enter' && event.code !== 'Space') return;
    event.preventDefault(); event.stopPropagation();
    if (event.repeat) return;
    if (step) {
      const vertical = event.code === 'ArrowDown' || event.code === 'ArrowUp';
      scene.moveSelection(vertical ? 0 : step, vertical ? step : 0);
    } else scene.confirmSelection();
    this.afterAction();
    if (step) {
      this.element.querySelector<HTMLButtonElement>('button[data-selected="true"]')?.focus({ preventScroll: true });
    }
  };

  private bookWasOpen = false;
  private pauseWasOpen = false;
  constructor(private readonly canvas: HTMLCanvasElement, private readonly afterAction: () => void) {
    document.addEventListener('keydown', this.onMenuKey);
    this.element.className = 'trail-menu';
    this.element.setAttribute('aria-label', 'Trail navigation');
    // Keep native menu targets in the same fullscreen surface as the canvas.
    this.canvas.parentElement!.append(this.element);
  }
  update(scene: AdventureScene | undefined, unfocused: boolean, pause?: PauseMenu, source: InputSource = 'keyboard'): void {
    const paused = unfocused || !!pause;
    const bookOpen = Boolean(scene?.stickerBook.open && !paused);
    this.menuScene = !paused && (bookOpen || scene?.screenState === 'title' || scene?.screenState === 'map'
      || scene?.screenState === 'travelling' || scene?.screenState === 'finish') ? scene : undefined;
    // Restore the opener's selection when the focused overlay is removed.
    const finishFocus = !paused && scene?.screenState === 'finish' && !bookOpen;
    const pauseOpen = !!pause;
    const leavingPause = !paused && this.pauseWasOpen;
    const restoreFocus = (!paused && !bookOpen && this.bookWasOpen) || leavingPause;
    this.pauseWasOpen = pauseOpen;
    this.bookWasOpen = bookOpen;
    const targets = paused ? pause?.targets ?? [] : scene?.menuTargets ?? [];
    const title = pause?.title ?? (bookOpen ? 'Sticker book'
      : this.menuScene?.screenState === 'title' ? 'Tiny Turbo Trails' : finishFocus ? 'Trail complete!' : 'Trail navigation');
    this.element.classList.toggle('has-selection-marker', Boolean(this.menuScene));
    this.element.setAttribute('role', bookOpen || pauseOpen ? 'dialog' : 'navigation');
    this.element.setAttribute('aria-label', title);
    if (pause || bookOpen) this.element.setAttribute('aria-modal', 'true');
    else this.element.removeAttribute('aria-modal');
    if (pause) {
      this.element.setAttribute('aria-description', source === 'touch' ? 'Tap a button to choose.'
        : source === 'controller' ? 'D-pad or stick to choose. Any face button to select. Start to go back.'
        : 'Arrows or Tab to choose. Space or Enter to select. Escape to go back. M for sound.');
    } else if (bookOpen) this.element.setAttribute('aria-description', scene!.stickerBook.description);
    else if (this.menuScene?.screenState === 'map') {
      this.element.setAttribute('aria-description', 'Left and right choose a trail. Up for Explore, down for Race. Space, Enter or a face button to start.');
    } else this.element.removeAttribute('aria-description');
    const signature = JSON.stringify([
      title, bookOpen ? scene?.stickerBook.revision : undefined,
      targets.map(({ label, selected, pressed, description, x, y, width, height }) => [label, selected, pressed, description, x, y, width, height]),
    ]);
    const bounds = this.canvas.getBoundingClientRect();
    Object.assign(this.element.style, { left: `${bounds.left}px`, top: `${bounds.top}px`, width: `${bounds.width}px`, height: `${bounds.height}px` });
    if (signature === this.signature && !restoreFocus) {
      if (pause && !this.element.contains(document.activeElement)) {
        this.element.querySelector<HTMLButtonElement>('button[data-selected="true"]')?.focus({ preventScroll: true });
      }
      return;
    }
    this.signature = signature;
    // Preserve focus when selection changes. Rebuild only when the screen changes.
    const existing = Array.from(this.element.querySelectorAll('button'));
    const rebuildWithFocus = existing.length !== targets.length && this.element.contains(document.activeElement);
    if (existing.length !== targets.length) this.element.replaceChildren();
    targets.forEach((target, index) => {
      const button = existing.length === targets.length ? existing[index] : document.createElement('button');
      button.type = 'button'; button.setAttribute('aria-label', target.label);
      if (target.description) button.setAttribute('aria-description', target.description);
      else button.removeAttribute('aria-description');
      if (target.pressed !== undefined) button.setAttribute('aria-pressed', String(target.pressed));
      else button.removeAttribute('aria-pressed');
      button.dataset.selected = String(Boolean(target.selected));
      const activate = () => {
        // A cancellation can change the page before the next frame replaces its buttons.
        if (pause && pause.title !== title) return;
        target.action();
        this.afterAction();
      };
      button.onclick = event => {
        activate();
        // A tap can pick a piece. The next Space should place it, even with mixed input.
        if (event.detail && scene?.inStation) this.canvas.focus({ preventScroll: true });
      };
      // Handle focused Space before BrowserInput consumes it as a menu confirmation, and
      // suppress native Enter repeats so one held key cannot confirm two screens.
      button.onkeydown = (event) => {
        // Move focus in key order, even when an arrow and Enter land between frames.
        const step = event.code === 'Tab' ? (event.shiftKey ? -1 : 1) : MENU_STEPS[event.code];
        if ((bookOpen && event.code === 'Tab') || (pause && (step || event.code === 'Escape' || event.code === 'KeyT'))) {
          event.preventDefault(); event.stopPropagation();
          if ((pause && pause.title !== title) || (event.repeat && event.code !== 'Tab')) return;
          if (event.code === 'Escape') pause?.back();
          else if (event.code === 'KeyT') pause?.leaveShortcut();
          else {
            const next = (index + step + targets.length) % targets.length;
            this.element.querySelectorAll('button')[next].focus({ preventScroll: true });
          }
          return;
        }
        if (!target.nativeSpace || (event.code !== 'Space' && event.code !== 'Enter')) return;
        event.preventDefault(); event.stopPropagation();
        if (!event.repeat) activate();
      };
      button.onfocus = () => {
        if (pause && pause.title !== title) return;
        target.focus?.();
      };
      // Skip is alone in the lower corner. Grow its hit area into the picture on small screens.
      const skip = this.menuScene?.screenState === 'travelling';
      Object.assign(button.style, {
        inset: skip
          ? `auto ${(426 - target.x - target.width) / 426 * 100}% ${(240 - target.y - target.height) / 240 * 100}% auto`
          : `${target.y / 240 * 100}% auto auto ${target.x / 426 * 100}%`,
        width: `${target.width / 426 * 100}%`, height: `${target.height / 240 * 100}%`,
        minWidth: skip ? '44px' : '', minHeight: skip ? '44px' : '',
      });
      if (!button.isConnected) this.element.append(button);
    });
    // Resume to gameplay so the next Space still jumps beside an optional action.
    if ((restoreFocus || rebuildWithFocus) && (!targets.length || scene?.screenState === 'playing')) {
      this.canvas.focus({ preventScroll: true });
    } else if (pauseOpen || bookOpen || finishFocus || restoreFocus || rebuildWithFocus || (this.menuScene && source === 'controller')) {
      this.element.querySelectorAll('button')[Math.max(0, targets.findIndex(target => target.selected))]?.focus({ preventScroll: true });
    }
  }
  dispose(): void { document.removeEventListener('keydown', this.onMenuKey); this.element.remove(); }
}
