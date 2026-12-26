export const LOGICAL_WIDTH = 426;
export const LOGICAL_HEIGHT = 240;

export interface ViewportSize { width: number; height: number }
export interface GameViewport extends ViewportSize { left: number; top: number }
export interface ViewportInsets { left: number; right: number; top: number; bottom: number }

/** All controls overlay the largest uniformly fitted camera inside the safe area. */
export function fitGameViewport(width: number, height: number, insets: ViewportInsets): GameViewport {
  const availableWidth = Math.max(0, width - insets.left - insets.right);
  const availableHeight = Math.max(0, height - insets.top - insets.bottom);
  const size = fitViewport(availableWidth, availableHeight);
  return { ...size, left: insets.left + (availableWidth - size.width) / 2,
    top: insets.top + (availableHeight - size.height) / 2 };
}

export function fitViewport(width: number, height: number): ViewportSize {
  // Uniform fractional fit preserves the full camera and the artwork's proportions.
  const scale = Math.max(0, Math.min(width / LOGICAL_WIDTH, height / LOGICAL_HEIGHT));
  return { width: LOGICAL_WIDTH * scale, height: LOGICAL_HEIGHT * scale };
}
