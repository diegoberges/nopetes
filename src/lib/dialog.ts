/** True when the point (x, y) falls outside `rect` — i.e. a click on a modal dialog's backdrop. */
export function isOutsideRect(
  rect: Pick<DOMRect, 'top' | 'left' | 'width' | 'height'>,
  x: number,
  y: number,
): boolean {
  return y < rect.top || y > rect.top + rect.height || x < rect.left || x > rect.left + rect.width
}
