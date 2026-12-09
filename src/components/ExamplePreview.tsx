import { useEffect, useRef } from 'react'
import { Polyline, Tooltip, useMap } from 'react-leaflet'
import { t } from '../i18n'
import { EXAMPLE_BOUNDS, EXAMPLE_TRACE } from '../lib/exampleTrace'
import { useOpenExample } from '../lib/useOpenExample'
import { useTrackContext } from '../state/TrackContext'

const positions = EXAMPLE_TRACE.map(([lat, lon]): [number, number] => [lat, lon])

/** Room the desktop import panel takes on the right of the map (its width and margin), so the
 * framed route sits clear of it. */
const PANEL_ROOM = 448

/** Before any route: the example drawn on its own ground, dashed ink on a white casing so it reads
 * as a suggestion, not a loaded route. Clicking it opens the example as a real plan. The map
 * frames it on arrival and again whenever the route is taken away. */
export function ExamplePreview() {
  const map = useMap()
  const { state } = useTrackContext()
  const { open } = useOpenExample()
  const hasTrack = state.track !== null
  const panelOpen = state.ui.importPanelOpen
  // Read when framing, without re-framing each time the panel opens or closes.
  const panelOpenRef = useRef(panelOpen)
  useEffect(() => {
    panelOpenRef.current = panelOpen
  }, [panelOpen])

  useEffect(() => {
    if (hasTrack) return
    const width = map.getSize().x
    const right = panelOpenRef.current && width >= 900 ? PANEL_ROOM : 24
    map.fitBounds(EXAMPLE_BOUNDS, {
      paddingTopLeft: [24, 24],
      paddingBottomRight: [right, 24],
      animate: false,
    })
  }, [map, hasTrack])

  if (hasTrack) return null
  const handlers = { click: () => void open() }
  return (
    <>
      <Polyline
        positions={positions}
        eventHandlers={handlers}
        pathOptions={{ color: '#fff', weight: 9, opacity: 0.9, className: 'cursor-pointer' }}
      >
        <Tooltip sticky direction="top" offset={[0, -8]}>
          {t('Ruta de ejemplo · Ver el ejemplo')}
        </Tooltip>
      </Polyline>
      <Polyline
        positions={positions}
        interactive={false}
        pathOptions={{ color: '#141414', weight: 3, opacity: 0.85, dashArray: '7 6', lineCap: 'butt' }}
      />
    </>
  )
}
