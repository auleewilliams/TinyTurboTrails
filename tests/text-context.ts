/** Record canvas copy without a DOM. Layout checks use the real fonts in Playwright. */
export function textContext(fillText: CanvasRenderingContext2D['fillText'] = () => {}): CanvasRenderingContext2D {
  return new Proxy({
    fillText,
    measureText: (text: string) => ({ width: text.length * 6 }),
  }, { get: (target, key) => Reflect.get(target, key) ?? (() => {}) }) as unknown as CanvasRenderingContext2D;
}
