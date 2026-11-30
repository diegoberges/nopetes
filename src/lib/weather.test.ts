import { describe, expect, it } from 'vitest'
import type { TrackPoint } from '../types/track'
import {
  addDays,
  averageSeries,
  bearingAt,
  buildOpenMeteoUrl,
  chooseWeatherSource,
  compassPoint,
  daysBetween,
  historicalYears,
  localToMinutes,
  parseOpenMeteo,
  relativeWind,
  sameDayInYear,
  sampleDistances,
  weatherAtDistance,
  weatherAtTime,
  type HourlySeries,
} from './weather'

const series = (overrides: Partial<HourlySeries> = {}): HourlySeries => ({
  time: ['2026-12-06T08:00', '2026-12-06T09:00', '2026-12-06T10:00'],
  temperature: [10, 12, 14],
  humidity: [80, 70, 60],
  windSpeed: [10, 20, 30],
  windFrom: [350, 10, 30],
  ...overrides,
})

describe('date helpers', () => {
  it('localToMinutes ignores the browser timezone', () => {
    expect(localToMinutes('2026-12-06T08:30') - localToMinutes('2026-12-06')).toBe(510)
  })

  it('addDays and daysBetween cross month/year boundaries', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3)
    expect(daysBetween('2027-01-02', '2026-12-30')).toBe(-3)
  })

  it('sameDayInYear handles Feb 29', () => {
    expect(sameDayInYear('2028-02-29', 2027)).toBe('2027-02-28')
    expect(sameDayInYear('2026-12-06', 2024)).toBe('2024-12-06')
  })
})

describe('chooseWeatherSource', () => {
  const today = '2026-11-30'
  it('forecast within the horizon (and the last few days)', () => {
    expect(chooseWeatherSource('2026-12-06', today)).toBe('forecast')
    expect(chooseWeatherSource('2026-12-15', today)).toBe('forecast')
    expect(chooseWeatherSource('2026-11-27', today)).toBe('forecast')
  })
  it('historical average beyond the horizon', () => {
    expect(chooseWeatherSource('2026-12-16', today)).toBe('historical')
  })
  it('archive for older past dates', () => {
    expect(chooseWeatherSource('2026-10-01', today)).toBe('archive')
  })
})

describe('historicalYears', () => {
  it('uses the previous years when they are archived', () => {
    expect(historicalYears('2027-04-25', '2026-11-30')).toEqual([2026, 2025, 2024])
  })
  it('skips a year whose window is not archived yet', () => {
    expect(historicalYears('2027-11-29', '2026-11-30')).toEqual([2025, 2024, 2023])
  })
})

describe('sampleDistances', () => {
  it('samples every km plus the finish', () => {
    expect(sampleDistances(3500)).toEqual([0, 1000, 2000, 3000, 3500])
  })
  it('widens the step for very long routes', () => {
    const d = sampleDistances(400_000)
    expect(d.length).toBeLessThanOrEqual(151)
    expect(d[1]).toBe(3000)
    expect(d.at(-1)).toBe(400_000)
  })
})

describe('bearing and relative wind', () => {
  const north: TrackPoint[] = [
    { lat: 0, lon: 0, ele: 0, distance: 0 },
    { lat: 0.01, lon: 0, ele: 0, distance: 1112 },
  ]
  const east: TrackPoint[] = [
    { lat: 0, lon: 0, ele: 0, distance: 0 },
    { lat: 0, lon: 0.01, ele: 0, distance: 1112 },
  ]

  it('computes the direction of travel', () => {
    expect(bearingAt(north, 500)).toBeCloseTo(0, 3)
    expect(bearingAt(east, 500)).toBeCloseTo(90, 3)
  })

  it('returns null on a degenerate track', () => {
    expect(bearingAt([{ lat: 0, lon: 0, ele: 0, distance: 0 }], 0)).toBeNull()
  })

  it('classifies head, tail and cross winds', () => {
    expect(relativeWind(0, 0)).toBe('head')
    expect(relativeWind(30, 350)).toBe('head')
    expect(relativeWind(180, 0)).toBe('tail')
    expect(relativeWind(90, 0)).toBe('cross-right')
    expect(relativeWind(270, 0)).toBe('cross-left')
  })

  it('compassPoint', () => {
    expect(compassPoint(0)).toBe('N')
    expect(compassPoint(359)).toBe('N')
    expect(compassPoint(225)).toBe('SO')
    expect(compassPoint(-90)).toBe('O')
  })
})

describe('weatherAtTime', () => {
  it('interpolates between hours', () => {
    const w = weatherAtTime(series(), localToMinutes('2026-12-06T08:30'))!
    expect(w.temperature).toBe(11)
    expect(w.humidity).toBe(75)
    expect(w.windSpeed).toBe(15)
  })

  it('interpolates wind direction across north', () => {
    expect(weatherAtTime(series(), localToMinutes('2026-12-06T08:30'))!.windFrom).toBeCloseTo(0, 6)
  })

  it('hits exact hours, including the last one', () => {
    expect(weatherAtTime(series(), localToMinutes('2026-12-06T10:00'))!.temperature).toBe(14)
  })

  it('is null outside the series', () => {
    expect(weatherAtTime(series(), localToMinutes('2026-12-06T07:00'))).toBeNull()
    expect(weatherAtTime(series(), localToMinutes('2026-12-06T11:00'))).toBeNull()
  })
})

describe('weatherAtDistance', () => {
  it('uses the nearest sample and the arrival time', () => {
    const data = {
      source: 'forecast' as const,
      samples: [
        { distance: 0, series: series() },
        { distance: 1000, series: series({ temperature: [20, 22, 24] }) },
      ],
    }
    // 900 m, arriving 1 h after an 08:00 start -> second sample at 09:00
    expect(weatherAtDistance(data, 900, '2026-12-06T08:00', 3600)!.temperature).toBe(22)
    expect(weatherAtDistance(data, 100, '2026-12-06T08:00', 0)!.temperature).toBe(10)
  })
})

describe('Open-Meteo', () => {
  it('builds a multi-location URL', () => {
    const url = new URL(
      buildOpenMeteoUrl(
        'forecast',
        [
          { lat: 39.47, lon: -0.37 },
          { lat: 39.48, lon: -0.38 },
        ],
        '2026-12-06',
        '2026-12-07',
      ),
    )
    expect(url.host).toBe('api.open-meteo.com')
    expect(url.searchParams.get('latitude')).toBe('39.4700,39.4800')
    expect(url.searchParams.get('start_date')).toBe('2026-12-06')
    expect(url.searchParams.get('timezone')).toBe('auto')
    expect(buildOpenMeteoUrl('archive', [{ lat: 1, lon: 1 }], 'a', 'b')).toContain(
      'archive-api.open-meteo.com',
    )
  })

  it('parses single and multi-location responses, filling gaps', () => {
    const loc = {
      hourly: {
        time: ['t0', 't1'],
        temperature_2m: [null, 5],
        relative_humidity_2m: [50, null],
        wind_speed_10m: [1, 2],
        wind_direction_10m: [90, 90],
      },
    }
    expect(parseOpenMeteo(loc)).toHaveLength(1)
    const [s] = parseOpenMeteo([loc, loc])
    expect(s.temperature).toEqual([5, 5])
    expect(s.humidity).toEqual([50, 50])
  })

  it('averages years with a vector mean for wind direction', () => {
    const a = series({
      time: ['2024-12-06T08:00'],
      temperature: [10],
      humidity: [60],
      windSpeed: [10],
      windFrom: [350],
    })
    const b = series({
      time: ['2025-12-06T08:00'],
      temperature: [14],
      humidity: [80],
      windSpeed: [20],
      windFrom: [10],
    })
    const avg = averageSeries([a, b], 2026)
    expect(avg.time).toEqual(['2026-12-06T08:00'])
    expect(avg.temperature).toEqual([12])
    expect(avg.humidity).toEqual([70])
    expect(avg.windSpeed).toEqual([15])
    expect(Math.min(avg.windFrom[0], 360 - avg.windFrom[0])).toBeLessThan(5)
  })
})
