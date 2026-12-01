import { TextInput, type TextInputProps } from 'flowbite-react'
import { useId, useRef, useState } from 'react'

/** Text input bound to a store value that the user can edit freely: while focused it shows
 * the raw draft, and only on blur/Enter is the draft parsed and committed. When not focused
 * it shows `format(value)`, so external changes (dragging on the profile, another row's edit)
 * are reflected immediately.
 *
 * An invalid draft is not thrown away silently: it stays in the field, marked as invalid with
 * `invalidMessage` under it, until the user fixes it or presses Escape to restore the value. */
export function CommitInput<T>({
  value,
  format,
  parse,
  onCommit,
  invalidMessage = 'Valor no válido',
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
} & Omit<TextInputProps, 'value' | 'onChange' | 'onBlur' | 'onFocus' | 'onKeyDown' | 'color'>) {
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
    <span className="relative block">
      <TextInput
        {...inputProps}
        color={invalid ? 'failure' : undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? messageId : undefined}
        value={draft ?? format(value)}
        onFocus={() => {
          if (!invalid) setDraft(format(value))
        }}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
          if (e.key === 'Escape') {
            e.stopPropagation()
            cancelledRef.current = true
            ;(e.target as HTMLInputElement).blur()
          }
        }}
      />
      {invalid && (
        <span
          id={messageId}
          role="alert"
          className="absolute top-full left-0 z-[1200] mt-1 rounded border border-red-200 bg-white px-1.5 py-0.5 text-[11px] whitespace-nowrap text-red-700 shadow-sm"
        >
          {typeof invalidMessage === 'function' ? invalidMessage(draft ?? '') : invalidMessage}
          {kept && <span className="block text-gray-600">Mientras tanto se usa {kept}</span>}
        </span>
      )}
    </span>
  )
}
