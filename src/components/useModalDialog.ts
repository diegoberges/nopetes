import { useEffect, type RefObject } from 'react'
import { isOutsideRect } from '../lib/dialog'

/**
 * Drives a native modal <dialog> from React state: `showModal()` when `open`, `close()` otherwise.
 * The browser handles the top layer, inert background, Escape and focus restoration. On open,
 * focus moves to a descendant marked `data-initial-focus`, if any. Browsers without `closedby`
 * (Safari) get a fallback light-dismiss: a click on the backdrop closes the dialog.
 */
export function useModalDialog(ref: RefObject<HTMLDialogElement | null>, open: boolean): void {
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open) {
      if (!dialog.open) {
        dialog.showModal()
        dialog.querySelector<HTMLElement>('[data-initial-focus]')?.focus()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [ref, open])

  useEffect(() => {
    const dialog = ref.current
    if (!dialog || !open || 'closedBy' in HTMLDialogElement.prototype) return
    const onClick = (e: MouseEvent) => {
      if (e.target === dialog && isOutsideRect(dialog.getBoundingClientRect(), e.clientX, e.clientY))
        dialog.close()
    }
    dialog.addEventListener('click', onClick)
    return () => dialog.removeEventListener('click', onClick)
  }, [ref, open])
}
