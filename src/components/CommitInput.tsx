import { useId, useRef, useState, type InputHTMLAttributes } from 'react'
import { fieldClass, type FieldVariant } from './fieldStyles'

/** Text input bound to a store value that the user can edit freely: while focused it shows
 * the raw draft, and only on blur/Enter is the draft parsed and committed. When not focused
 * it shows `format(value)`, so external changes (dragging on the profile, another row's edit)
 * are reflected immediately.
 *
 * An invalid draft is not thrown away silently: it stays in the field, marked as invalid with
 * `invalidMessage` under it, until the user fixes it or presses Escape to restore the value.
 *
 * Drawn in the world's field style: a figure on a dotted rule, no box (see fieldStyles). */
export function CommitInput<T>({
  value,
  format,
  parse,
  onCommit,
  invalidMessage = 'Valor no válido',
  variant = 'figure',
  className = '',
  ...inputProps
}: {
  value: T
  format: (value: T) => string
  /** Returns `undefined` when the text is invalid. */
  parse: (text: string) => T | undefined
  onCommit: (value: T) => void
  /** Shown under the field when the typed text can't be parsed, e.g. "Usa m:ss, como 5:30".
   * A function gets the typed text, for messages that depend on it. */
  invalidMessage?: string | ((text: string) => string)
  variant?: FieldVariant
  /** Classes for the wrapper (width, placement). */
  className?: string
} & Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange' | 'onBlur' | 'onFocus' | 'onKeyDown' | 'className'
>) {
  const [draft, setDraft] = useState<string | null>(null)
  const [invalid, setInvalid] = useState(false)
  const cancelledRef = useRef(false)
  const messageId = useId()
  // The value still in use while the draft is invalid, so nothing changes silently.
  const kept = invalid ? format(value) : ''

  function commit() {
    if (cancelledRef.current || draft === null) {
      cancelledRef.current = false
      setDraft(null)
      setInvalid(false)
      return
    }
    const parsed = parse(draft)
    if (parsed === undefined) {
      setInvalid(true) // keep the draft so the user can fix it
      return
    }
    onCommit(parsed)
    setDraft(null)
    setInvalid(false)
  }

  return (
    <span className={`relative block ${className}`}>
      <input
        type="text"
        autoComplete="off"
        spellCheck={false}
        {...inputProps}
        className={fieldClass(variant, invalid)}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? messageId : undefined}
        value={draft ?? format(value)}
        onFocus={(e) => {
          if (!invalid) setDraft(format(value))
          e.currentTarget.select()
        }}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') {
            e.stopPropagation()
            cancelledRef.current = true
            e.currentTarget.blur()
          }
        }}
      />
      {invalid && (
        <span
          id={messageId}
          role="alert"
          className="absolute top-full left-0 z-[1200] mt-1.5 border border-tape bg-white px-1.5 py-1 text-[11px] leading-snug whitespace-nowrap text-tape"
        >
          {typeof invalidMessage === 'function' ? invalidMessage(draft ?? '') : invalidMessage}
          {kept && <span className="block text-gray-600">Mientras tanto se usa {kept}</span>}
        </span>
      )}
    </span>
  )
}
