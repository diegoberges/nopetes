// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { isGpxFile, trackFromGpxFile } from './gpxFile'

const gpx = (trkpts: string, name = '') =>
  `<?xml version="1.0"?><gpx version="1.1"><trk>${name ? `<name>${name}</name>` : ''}<trkseg>${trkpts}</trkseg></trk></gpx>`

const pt = (lat: number, ele: number) => `<trkpt lat="${lat}" lon="-3"><ele>${ele}</ele></trkpt>`

describe('gpxFile', () => {
  it('recognises GPX files by extension or type', () => {
    expect(isGpxFile(new File([''], 'ruta.GPX'))).toBe(true)
    expect(isGpxFile(new File([''], 'ruta', { type: 'application/gpx+xml' }))).toBe(true)
    expect(isGpxFile(new File([''], 'ruta.fit'))).toBe(false)
  })

  it('reads a track, named after the file when the GPX has no name', async () => {
    const track = await trackFromGpxFile(new File([gpx(pt(40, 600) + pt(40.01, 650))], 'Maraton.gpx'))
    expect(track.name).toBe('Maraton')
    expect(track.source).toBe('gpx')
    expect(track.points).toHaveLength(2)
    expect(track.totalDistanceMeters).toBeGreaterThan(1000)
    expect(track.totalElevationGainMeters).toBeGreaterThan(0)
  })

  it('rejects a file with fewer than two points', async () => {
    await expect(trackFromGpxFile(new File([gpx(pt(40, 600))], 'x.gpx'))).rejects.toThrow(
      /menos de dos puntos/,
    )
  })
})
