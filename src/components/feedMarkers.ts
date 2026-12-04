import type { FeedMarkerType } from '../types/track'
import { t } from '../i18n'

/** `color` fills the pins (with a white icon); `ink` is the darker version for an icon on
 * white, such as in buttons. Icons live in icons.tsx. */
export const FEED_MARKER_STYLE: Record<FeedMarkerType, { label: string; color: string; ink: string }> = {
  food: { label: t('Comida'), color: '#f59e0b', ink: '#b45309' },
  drink: { label: t('Agua'), color: '#0ea5e9', ink: '#0369a1' },
}

export const FEED_ICON_PATH: Record<FeedMarkerType, string> = {
  // A banana: a crescent with a small stalk at its upper end.
  food: 'M3.4 2.2c-.5 0-.9.4-.9.9v.9c-.6.2-1 .7-1 1.3.4 5.4 4.8 9.3 10.3 9.1 1.1 0 2-.7 2.4-1.6.2-.5-.2-1-.7-1-4.4.1-7.6-2.6-8.4-6.7-.1-.6-.5-1-1-1.1V3.1c0-.5-.4-.9-.9-.9h.2Z',
  // A drop of water.
  drink:
    'M8 1.6c-.3 0-.5.1-.6.3C6.3 3.4 3.4 7.1 3.4 9.9a4.6 4.6 0 0 0 9.2 0c0-2.8-2.9-6.5-4-8-.1-.2-.4-.3-.6-.3Z',
}

/** The same feed icon as an SVG string, for Leaflet's HTML markers. */
export function feedIconSvg(type: FeedMarkerType, size: number, color: string): string {
  return `<svg viewBox="0 0 16 16" width="${size}" height="${size}" aria-hidden="true"><path d="${FEED_ICON_PATH[type]}" fill="${color}"/></svg>`
}
