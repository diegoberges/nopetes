import type { Track } from '../types/track'
import { buildTrackPoints, totalElevationGain } from './geo'
import { parseGpx, parseGpxName } from './gpx'
import { t } from '../i18n'

/** True for files that look like a GPX (by name or type), e.g. when dropped on the page. */
export function isGpxFile(file: File): boolean {
  return /\.gpx$/i.test(file.name) || file.type === 'application/gpx+xml'
}

/** Reads a GPX file into a track. Throws an Error with a message for the user when the file
 * can't be used. */
export async function trackFromGpxFile(file: File): Promise<Track> {
  return trackFromGpxText(await file.text(), file.name.replace(/\.gpx$/i, ''))
}

/** Reads GPX text into a track; `fallbackName` names it when the GPX has no name. */
export function trackFromGpxText(text: string, fallbackName: string): Track {
  const points = buildTrackPoints(parseGpx(text))
  if (points.length < 2)
    throw new Error(t('El archivo GPX tiene menos de dos puntos: no hay recorrido que planificar.'))
  return {
    id: crypto.randomUUID(),
    name: parseGpxName(text, fallbackName),
    source: 'gpx',
    points,
    totalDistanceMeters: points.at(-1)!.distance,
    totalElevationGainMeters: totalElevationGain(points),
    createdAt: new Date().toISOString(),
  }
}
