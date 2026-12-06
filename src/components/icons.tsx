import type { FeedMarkerType } from '../types/track'
import { FEED_ICON_PATH } from './feedMarkers'
import { POI_PATH } from './poiMarks'

/** The app's few icons, drawn on one 16×16 grid: filled shapes for the feeds (they sit inside
 * coloured pins; paths in feedMarkers.ts), a 1.75px round stroke for actions. */
export function FeedIcon({
  type,
  className = 'h-3.5 w-3.5',
}: Readonly<{ type: FeedMarkerType; className?: string }>) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden="true" focusable="false">
      <path d={FEED_ICON_PATH[type]} fill="currentColor" />
    </svg>
  )
}

export function CloseIcon({ className = 'h-3 w-3' }: Readonly<{ className?: string }>) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden="true" focusable="false">
      <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" />
    </svg>
  )
}

/** Round close button shared by the floating panels and the undo notice. */
export function CloseButton({
  label,
  onClick,
  initialFocus,
}: Readonly<{
  label: string
  onClick: () => void
  /** Receives focus when its modal dialog opens (see useModalDialog). */
  initialFocus?: boolean
}>) {
  return (
    <button
      type="button"
      data-initial-focus={initialFocus || undefined}
      aria-label={label}
      onClick={onClick}
      className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-800 focus-visible:outline-2 focus-visible:outline-ink pointer-coarse:p-2.5"
    >
      <CloseIcon />
    </button>
  )
}

/** A water source near the route (hollow drop, so it doesn't read as a planned drink). */
export function WaterSourceIcon({ className = 'h-3 w-3' }: Readonly<{ className?: string }>) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden="true" focusable="false">
      <path d={POI_PATH.water} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" />
    </svg>
  )
}
