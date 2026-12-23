import { useEffect, useState, type RefObject } from 'react'

/** Whether a scrolling box has content below its fold, kept up to date as it scrolls, resizes or
 * its content changes size. */
export function useMoreBelow(ref: RefObject<HTMLElement | null>): boolean {
  const [more, setMore] = useState(false)
  useEffect(() => {
    const box = ref.current
    if (!box) return
    const check = () => setMore(box.scrollHeight - box.scrollTop - box.clientHeight > 4)
    check()
    box.addEventListener('scroll', check, { passive: true })
    const observer = new ResizeObserver(check)
    observer.observe(box)
    for (const child of box.children) observer.observe(child)
    return () => {
      box.removeEventListener('scroll', check)
      observer.disconnect()
    }
  }, [ref])
  return more
}
