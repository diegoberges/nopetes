import { useCallback, useState } from 'react'
import type { Track } from '../types/track'
import { defaultSplitMeters, SPLIT_OPTIONS, type SplitMeters } from './planSheet'

const KEY_PREFIX = 'run-planification:split:'

function readSplit(track: Track | null): SplitMeters | null {
  if (!track) return null
  try {
    const n = Number(localStorage.getItem(KEY_PREFIX + track.id))
    return (SPLIT_OPTIONS as readonly number[]).includes(n) ? (n as SplitMeters) : null
  } catch {
    return null
  }
}

/** Split interval of the plan sheet: the user's choice for this route if they made one
 * (remembered per route in this browser), otherwise the default for its distance. */
export function useSplitInterval(track: Track | null): [SplitMeters, (next: SplitMeters) => void] {
  // Keyed by track id so loading another route picks up its own choice.
  const [chosen, setChosen] = useState<{ trackId: string | null; split: SplitMeters | null }>(() => ({
    trackId: track?.id ?? null,
    split: readSplit(track),
  }))
  const current = chosen.trackId === (track?.id ?? null) ? chosen.split : readSplit(track)
  const split = current ?? defaultSplitMeters(track?.totalDistanceMeters ?? 0)

  const set = useCallback(
    (next: SplitMeters) => {
      setChosen({ trackId: track?.id ?? null, split: next })
      if (!track) return
      try {
        localStorage.setItem(KEY_PREFIX + track.id, String(next))
      } catch {
        // Storage unavailable: the choice lasts for this session only.
      }
    },
    [track],
  )

  return [split, set]
}
