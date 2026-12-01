import { formatElevation } from '../../lib/pace'
import { poiLabel } from '../../lib/pois'
import { usePois } from '../../lib/usePois'
import { POI_INK, POI_PATH } from '../poiMarks'
import type { ProfileScales } from './scales'

const MARK = 9

/** OpenStreetMap points along the profile: water sources as hollow drops on the baseline,
 * summits and passes as small marks just above the line, each with its name on hover. */
export function PoiMarks({
  scales,
  eleAt,
}: Readonly<{ scales: ProfileScales; eleAt: (d: number) => number }>) {
  const { pois } = usePois()
  return (
    <g>
      {pois.map((poi) => {
        const x = scales.x(poi.distance)
        const y =
          poi.kind === 'water' ? scales.bottom - MARK / 2 - 2 : scales.y(eleAt(poi.distance)) - MARK / 2 - 4
        const name = `${poiLabel(poi)}${poi.ele === undefined ? '' : ` · ${formatElevation(poi.ele)}`} · km ${(poi.distance / 1000).toFixed(1)}`
        return (
          <g key={poi.id} transform={`translate(${x - MARK / 2} ${y - MARK / 2}) scale(${MARK / 16})`}>
            <title>{name}</title>
            <path
              d={POI_PATH[poi.kind]}
              fill={poi.kind === 'water' ? 'white' : poi.kind === 'peak' ? POI_INK.peak : 'none'}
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
