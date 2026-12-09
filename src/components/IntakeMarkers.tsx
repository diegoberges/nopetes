import L from 'leaflet'
import { Marker } from 'react-leaflet'
import { interpolateAtDistance } from '../lib/geo'
import { intakeLabel, type Intake } from '../lib/nutrition'
import { formatClock } from '../lib/plan'
import { useIntakes } from '../lib/useIntakes'
import { bearingAt } from '../lib/weather'
import { useTrackContext } from '../state/TrackContext'
import { FEED_MARKER_STYLE } from './feedMarkers'
import { SACHET_BODY, SACHET_SEAL } from './intakeMarks'
import { formatKmShort } from '../lib/pace'

/** The icon box, centred on the route point. */
const BOX = 56
/** How far the glyph stands off the route, to the runner's left (the wind discs take the right). */
const OFFSET = 15
/** Half the length of the notch across the route. */
const NOTCH = 7

/** A take is a moment on the clock, not a station: it is drawn as a short notch across the
 * route, like a timing mat at a checkpoint, in the food ink with a board edge, and its sachet
 * (and salt pill) stand beside it on the runner's left, unboxed, on a soft board halo. */
function intakeIcon(t: Intake, bearing: number): L.DivIcon {
  const { color, ink } = FEED_MARKER_STYLE.food
  const c = BOX / 2
  const rad = (bearing * Math.PI) / 180
  // Screen direction of travel is (sin, -cos); the runner's left is (-cos, -sin).
  const lx = c - Math.cos(rad) * OFFSET
  const ly = c - Math.sin(rad) * OFFSET
  const notch = `<g transform="rotate(${bearing} ${c} ${c})"><line x1="${c - NOTCH}" y1="${c}" x2="${c + NOTCH}" y2="${c}" stroke="#fbfaf7" stroke-width="5.5" stroke-linecap="round"/><line x1="${c - NOTCH}" y1="${c}" x2="${c + NOTCH}" y2="${c}" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/></g>`
  const both = t.grams > 0 && t.salt
  const sachetY = ly - (both ? 11 : 8)
  const pillY = both ? ly + 5 : ly - 3
  const sachet =
    t.grams > 0
      ? `<g transform="translate(${lx - 6} ${sachetY})"><path d="${SACHET_BODY}" fill="${color}" stroke="${ink}" stroke-width="1.4" stroke-linejoin="round"/><path d="${SACHET_SEAL}" fill="${ink}" stroke="${ink}" stroke-width="1" stroke-linejoin="round"/></g>`
      : ''
  const pill = t.salt
    ? `<rect x="${lx - 5}" y="${pillY}" width="10" height="6" rx="3" fill="#fbfaf7" stroke="#3f3e3a" stroke-width="1.4"/>`
    : ''
  const html = `<svg width="${BOX}" height="${BOX}" viewBox="0 0 ${BOX} ${BOX}" aria-hidden="true" style="overflow:visible">${notch}<g style="pointer-events:auto;filter:drop-shadow(0 0 1.5px #fbfaf7) drop-shadow(0 0 1px #fbfaf7)">${sachet}${pill}</g></svg>`
  // The box is empty space around the route: only the glyph takes the pointer (and shows the
  // marker's title), so hovering the line beside a take still reads the point.
  return L.divIcon({ html, className: '!pointer-events-none', iconSize: [BOX, BOX], iconAnchor: [c, c] })
}

/** The nutrition takes on the map, where the plan's clock puts them: the same sachet and pill
 * as on the profile and the sheet. Hover names the take (time and km). Switched from the Capas
 * card ("Geles y sal"). */
export function IntakeMarkers() {
  const takes = useIntakes()
  const { state } = useTrackContext()
  const track = state.track
  if (!track || !state.settings.mapLayers.intakes) return null
  return (
    <>
      {takes.map((t) => {
        const at = interpolateAtDistance(track.points, t.distance)
        if (!at) return null
        return (
          <Marker
            key={t.seconds}
            position={[at.lat, at.lon]}
            icon={intakeIcon(t, bearingAt(track.points, t.distance) ?? 0)}
            keyboard={false}
            title={`${intakeLabel(t)} · ${formatClock(t.seconds)} · km ${formatKmShort(t.distance)}`}
          />
        )
      })}
    </>
  )
}
