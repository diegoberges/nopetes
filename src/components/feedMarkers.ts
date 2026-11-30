import type { FeedMarkerType } from '../types/track'

export const FEED_MARKER_STYLE: Record<FeedMarkerType, { label: string; glyph: string; color: string }> = {
  food: { label: 'Comida', glyph: '🍌', color: '#f59e0b' },
  drink: { label: 'Agua', glyph: '💧', color: '#0ea5e9' },
}
