import { formatElevation, formatKmShort } from '../../lib/pace'
import { poiLabel, spaceOut, type Poi } from '../../lib/pois'
import { usePois } from '../../lib/usePois'
import { useTrackContext } from '../../state/TrackContext'
import { POI_INK, POI_PATH, poiLayerOn } from '../poiMarks'
import type { ProfileScales } from './scales'

const MARK = 9
/** Room between two summit or pass marks, px. */
const MIN_GAP = 14

/** OpenStreetMap points along the profile: water sources as hollow drops on the baseline,
 * summits and passes as small marks just above the line, each with its name on hover. */
function poiFill(kind: Poi['kind']): string {
  if (kind === 'water') return 'white'
  if (kind === 'pass') return 'none'
  return POI_INK[kind]
}

export function PoiMarks({
  scales,
  eleAt,
}: Readonly<{ scales: ProfileScales; eleAt: (d: number) => number }>) {
  const { pois } = usePois()
  const { state } = useTrackContext()
  const layers = state.settings.mapLayers
  const shown = spaceOut(
    pois.filter((p) => !p.minor && poiLayerOn(p.kind, layers)),
    (p) => ({ x: scales.x(p.distance), y: scales.y(eleAt(p.distance)) }),
    MIN_GAP,
  )
  return (
    <g>
      {shown.map((poi) => {
        const x = scales.x(poi.distance)
        const y =
          poi.kind === 'water' ? scales.bottom - MARK / 2 - 2 : scales.y(eleAt(poi.distance)) - MARK / 2 - 4
        const label = poi.ele === undefined ? poiLabel(poi) : `${poiLabel(poi)} · ${formatElevation(poi.ele)}`
        const name = `${label} · km ${formatKmShort(poi.distance)}`
        return (
          <g key={poi.id} transform={`translate(${x - MARK / 2} ${y - MARK / 2}) scale(${MARK / 16})`}>
            <title>{name}</title>
            <path
              d={POI_PATH[poi.kind]}
              fill={poiFill(poi.kind)}
              stroke={POI_INK[poi.kind]}
              strokeWidth={poi.kind === 'pass' ? 2.4 : 2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </g>
        )
      })}
    </g>
  )
}
