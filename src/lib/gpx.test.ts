// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { parseGpx, parseGpxName } from './gpx'

const gpx = (body: string, meta = '') =>
  `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="test" xmlns="http://www.topografix.com/GPX/1/1">${meta}${body}</gpx>`

describe('parseGpx', () => {
  it('parses track points with elevation', () => {
    const points = parseGpx(
      gpx(`<trk><trkseg>
        <trkpt lat="40.1" lon="-3.5"><ele>650.5</ele></trkpt>
        <trkpt lat="40.2" lon="-3.6"><ele>655</ele></trkpt>
      </trkseg></trk>`),
    )
    expect(points).toEqual([
      { lat: 40.1, lon: -3.5, ele: 650.5 },
      { lat: 40.2, lon: -3.6, ele: 655 },
    ])
  })

  it('concatenates multiple segments and tracks in order', () => {
    const points = parseGpx(
      gpx(`<trk><trkseg><trkpt lat="1" lon="1"/></trkseg><trkseg><trkpt lat="2" lon="2"/></trkseg></trk>
           <trk><trkseg><trkpt lat="3" lon="3"/></trkseg></trk>`),
    )
    expect(points.map((p) => p.lat)).toEqual([1, 2, 3])
  })

  it('uses null for missing or invalid elevation', () => {
    const points = parseGpx(
      gpx(`<trk><trkseg>
        <trkpt lat="1" lon="1"></trkpt>
        <trkpt lat="2" lon="2"><ele>n/a</ele></trkpt>
      </trkseg></trk>`),
    )
    expect(points.map((p) => p.ele)).toEqual([null, null])
  })

  it('skips points with invalid coordinates', () => {
    const points = parseGpx(
      gpx(`<trk><trkseg><trkpt lat="x" lon="1"/><trkpt lat="2" lon="2"/></trkseg></trk>`),
    )
    expect(points).toHaveLength(1)
  })

  it('works without a default namespace', () => {
    expect(parseGpx('<gpx><trk><trkseg><trkpt lat="1" lon="2"/></trkseg></trk></gpx>')).toHaveLength(1)
  })

  it('throws on malformed XML', () => {
    expect(() => parseGpx('<gpx><trk>')).toThrow(/XML inválido/)
  })

  it('throws when there are no track points', () => {
    expect(() => parseGpx(gpx('<wpt lat="1" lon="1"/>'))).toThrow(/no contiene ningún track/)
  })

  it('throws when no point has valid coordinates', () => {
    expect(() => parseGpx(gpx('<trk><trkseg><trkpt lat="a" lon="b"/></trkseg></trk>'))).toThrow(
      /coordenadas válidas/,
    )
  })
})

describe('parseGpxName', () => {
  it('prefers the track name', () => {
    const text = gpx('<trk><name> Maratón </name></trk>', '<metadata><name>Meta</name></metadata>')
    expect(parseGpxName(text, 'file')).toBe('Maratón')
  })

  it('falls back to the metadata name', () => {
    expect(parseGpxName(gpx('<trk></trk>', '<metadata><name>Meta</name></metadata>'), 'file')).toBe('Meta')
  })

  it('falls back to the provided name', () => {
    expect(parseGpxName(gpx('<trk></trk>'), 'file')).toBe('file')
  })
})
