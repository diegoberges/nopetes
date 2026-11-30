/** Starts a horizontal drag from a pointerdown on an SVG child: reports the pointer's x
 * (relative to the SVG's left edge) on every move until the pointer is released. Stops
 * propagation so the timeline's own pointer handlers (zone drawing, deselect) don't fire. */
export function startHorizontalDrag(e: React.PointerEvent<SVGElement>, onMove: (x: number) => void): void {
  e.stopPropagation()
  e.preventDefault()
  const svg = e.currentTarget.ownerSVGElement
  if (!svg) return
  const left = svg.getBoundingClientRect().left

  function handleMove(moveEvent: PointerEvent) {
    onMove(moveEvent.clientX - left)
  }
  function handleUp() {
    window.removeEventListener('pointermove', handleMove)
    window.removeEventListener('pointerup', handleUp)
    window.removeEventListener('pointercancel', handleUp)
  }

  window.addEventListener('pointermove', handleMove)
  window.addEventListener('pointerup', handleUp)
  window.addEventListener('pointercancel', handleUp)
}
