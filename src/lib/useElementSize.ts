import { useCallback, useLayoutEffect, useState } from 'react'

/** Tracks an element's rendered size (CSS pixels) with a ResizeObserver. Returns a callback
 * ref, so it keeps working when the element mounts later than the component (e.g. only once
 * a track is loaded). */
export function useElementSize<T extends Element>(): [
  (el: T | null) => void,
  { width: number; height: number },
] {
  const [element, setElement] = useState<T | null>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const ref = useCallback((el: T | null) => setElement(el), [])

  useLayoutEffect(() => {
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])

  return [ref, size]
}
