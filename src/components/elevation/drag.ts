/** Starts a horizontal drag from a pointerdown on an SVG child: reports the pointer's x
 * (relative to the SVG's left edge) on every move of *that* pointer until it is released,
 * cancelled (e.g. the browser takes over to scroll) or the window loses focus. A second
 * finger or pointer is ignored. Stops propagation so the timeline's own pointer handlers
 * (zone drawing, deselect) don't fire. */
export function startHorizontalDrag(e: React.PointerEvent<SVGElement>, onMove: (x: number) => void): void {
  e.stopPropagation()
  e.preventDefault()
  const svg = e.currentTarget.ownerSVGElement
  if (!svg) return
  const left = svg.getBoundingClientRect().left
  const pointerId = e.pointerId

  function handleMove(moveEvent: PointerEvent) {
    if (moveEvent.pointerId === pointerId) onMove(moveEvent.clientX - left)
  }
  function handleEnd(endEvent: Event) {
    if (endEvent instanceof PointerEvent && endEvent.pointerId !== pointerId) return
    window.removeEventListener('pointermove', handleMove)
    window.removeEventListener('pointerup', handleEnd)
    window.removeEventListener('pointercancel', handleEnd)
    window.removeEventListener('blur', handleEnd)
  }

  window.addEventListener('pointermove', handleMove)
  window.addEventListener('pointerup', handleEnd)
  window.addEventListener('pointercancel', handleEnd)
  window.addEventListener('blur', handleEnd)
}
