import type { AdventureScene } from './adventure-scene';
import type { InputSource } from '../core/input';
import type { MenuTarget } from './overworld';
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

  private dragging?: { handlers: NonNullable<MenuTarget['drag']>; pointer: number; x: number; y: number; moved: boolean };
  private suppressClick = false;
  private activityWasOpen = false;
  private pauseWasOpen = false;
  private point(event: PointerEvent): { x: number; y: number } {
    const bounds = this.canvas.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) * 426 / bounds.width, y: (event.clientY - bounds.top) * 240 / bounds.height };
  }
  private cancelDrag(): void { this.dragging?.handlers.cancel(); this.dragging = undefined; }
  constructor(private readonly canvas: HTMLCanvasElement, private readonly afterAction: () => void) {
    document.addEventListener('keydown', this.onMenuKey);
    this.element.className = 'trail-menu';
    this.element.setAttribute('aria-label', 'Trail navigation');
    // Keep native menu targets in the same fullscreen surface as the canvas.
    this.canvas.parentElement!.append(this.element);
    this.element.onpointermove = event => {
      const drag = this.dragging;
      if (!drag || event.pointerId !== drag.pointer) return;
      const { x, y } = this.point(event);
      drag.moved ||= Math.hypot(x - drag.x, y - drag.y) > 3;
      drag.handlers.move(x, y);
    };
    this.element.onpointerup = event => {
      const drag = this.dragging;
      if (!drag || event.pointerId !== drag.pointer) return;
      const { x, y } = this.point(event);
      this.dragging = undefined;
      if (drag.moved) { this.suppressClick = true; drag.handlers.end(x, y); }
      else drag.handlers.cancel();
    };
    this.element.onpointercancel = () => this.cancelDrag();
    this.element.onlostpointercapture = () => this.cancelDrag();
    this.element.addEventListener('click', event => {
      if (this.suppressClick) { event.preventDefault(); event.stopPropagation(); this.suppressClick = false; }
    }, true);
  }
  update(scene: AdventureScene | undefined, unfocused: boolean, pause?: PauseMenu, source: InputSource = 'keyboard'): void {
    const paused = unfocused || !!pause;
    const activityOpen = Boolean(scene?.educationOverlay.open && !paused);
    this.menuScene = !paused && !activityOpen && (scene?.screenState === 'title' || scene?.screenState === 'map') ? scene : undefined;
    // Restore the opener's selection when the focused overlay is removed.
    const finishFocus = !paused && scene?.screenState === 'finish' && !activityOpen;
    const pauseOpen = !!pause;
    const leavingPause = !paused && this.pauseWasOpen;
    const restoreFocus = (!paused && !activityOpen && this.activityWasOpen) || leavingPause;
    this.pauseWasOpen = pauseOpen;
    this.activityWasOpen = activityOpen;
    if (paused || !scene?.educationOverlay.open) this.cancelDrag();
    const targets = paused ? pause?.targets ?? [] : scene?.menuTargets ?? [];
    const title = pause?.title ?? (activityOpen ? scene!.educationOverlay.title
      : this.menuScene?.screenState === 'title' ? 'Tiny Turbo Trails' : 'Trail navigation');
    this.element.classList.toggle('has-selection-marker', Boolean(this.menuScene));
    this.element.setAttribute('role', activityOpen || pauseOpen ? 'dialog' : 'navigation');
    this.element.setAttribute('aria-label', title);
    if (pause) {
      this.element.setAttribute('aria-modal', 'true');
      this.element.setAttribute('aria-description', source === 'touch' ? 'Tap a button to choose.'
        : source === 'controller' ? 'D-pad or stick to choose. Any face button to select. Start to go back.'
        : 'Arrows or Tab to choose. Space or Enter to select. Escape to go back. M for sound.');
    } else {
      this.element.removeAttribute('aria-modal');
      if (this.menuScene?.screenState === 'map') {
        this.element.setAttribute('aria-description', 'Left and right choose a trail. Up for Explore, down for Race. Space, Enter or a face button to start.');
      } else this.element.removeAttribute('aria-description');
    }
    const signature = JSON.stringify([
      title, activityOpen ? scene?.educationOverlay.revision : undefined,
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
      if (target.pressed !== undefined || (!pause && !this.menuScene && target.selected !== undefined)) button.setAttribute('aria-pressed', String(target.pressed ?? target.selected));
      else button.removeAttribute('aria-pressed');
      button.dataset.selected = String(Boolean(target.selected));
      const activate = () => {
        // A cancellation can change the page before the next frame replaces its buttons.
        if (pause && pause.title !== title) return;
        target.action();
        this.afterAction();
      };
      button.onclick = activate;
      button.style.touchAction = target.drag ? 'none' : '';
      button.onpointerdown = event => {
        this.suppressClick = false;
        if (!target.drag || !event.isPrimary || event.button !== 0) return;
        const { x, y } = this.point(event);
        this.dragging = { handlers: target.drag, pointer: event.pointerId, x, y, moved: false };
        target.drag.start(x, y);
        button.setPointerCapture(event.pointerId);
      };
      // Handle focused Space before BrowserInput consumes it as a menu confirmation, and
      // suppress native Enter repeats so one held key cannot confirm two screens.
      button.onkeydown = (event) => {
        // Move focus in key order, even when an arrow and Enter land between frames.
        const step = event.code === 'Tab' ? (event.shiftKey ? -1 : 1) : MENU_STEPS[event.code];
        if (pause && (step || event.code === 'Escape' || event.code === 'KeyT')) {
          event.preventDefault(); event.stopPropagation();
          if (pause.title !== title || (event.repeat && event.code !== 'Tab')) return;
          if (event.code === 'Escape') pause.back();
          else if (event.code === 'KeyT') pause.leaveShortcut();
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
        if (target.focus) target.focus();
        else if (scene?.screenState === 'finish') scene.focusFinish(index);
      };
      Object.assign(button.style, { left: `${target.x / 426 * 100}%`, top: `${target.y / 240 * 100}%`,
        width: `${target.width / 426 * 100}%`, height: `${target.height / 240 * 100}%` });
      if (!button.isConnected) this.element.append(button);
    });
    // Resume to gameplay so the next Space still jumps beside an optional action.
    if (restoreFocus && (!targets.length || scene?.screenState === 'playing')) {
      this.canvas.focus({ preventScroll: true });
    } else if (pauseOpen || activityOpen || restoreFocus || rebuildWithFocus || (this.menuScene && source === 'controller')
      || (finishFocus && this.element.contains(document.activeElement))) {
      this.element.querySelectorAll('button')[Math.max(0, targets.findIndex(target => target.selected))]?.focus({ preventScroll: true });
    }
  }
  dispose(): void { document.removeEventListener('keydown', this.onMenuKey); this.cancelDrag(); this.element.remove(); }
}
