import { createPortal } from 'react-dom'
import { useId, useState, type InputHTMLAttributes } from 'react'
import { FIELD_VARIANT, fieldClass, type FieldVariant } from './fieldStyles'
import { t } from '../i18n'

/** Text input bound to a store value that the user can edit freely: while focused it shows
 * the raw draft, and only on blur/Enter is the draft parsed and committed. When not focused
 * it shows `format(value)`, so external changes (dragging on the profile, another row's edit)
 * are reflected immediately.
 *
 * An invalid draft is not thrown away silently: it stays in the field, marked as invalid with
 * `invalidMessage` under it, until the user fixes it or presses Escape to restore the value.
 *
 * Drawn in the world's field style: a figure on a dotted rule, no box (see fieldStyles). */
/** An input under a formatted display covers it; a fitted one shares the grid cell with its sizer. */
function inputLayoutClass(hasDisplay: boolean, fit: boolean): string {
  if (hasDisplay) return 'absolute inset-0 h-full'
  return fit ? 'col-start-1 row-start-1' : ''
}

export function CommitInput<T>({
  value,
  format,
  parse,
  onCommit,
  invalidMessage = t('Valor no válido'),
  variant = 'figure',
  fit = false,
  messageSlot,
  messageLabel,
  display,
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
  /** Size the field to what it holds (or its placeholder), so the dotted rule runs only as far
   * as the figure written on it. */
  fit?: boolean
  /** Where the invalid message goes instead of floating under the field: a strip of the page
   * that opens for it (the top bar's), so it never covers neighbouring values or the map. */
  messageSlot?: HTMLElement | null
  /** The field's name, leading its message in the slot (which sits away from the field). */
  messageLabel?: string
  /** Drawn instead of the text while the field isn't being edited (the finish clock's LED
   * digits); the field itself stays on top, invisible, to be clicked or tabbed into. */
  display?: (text: string) => React.ReactNode
  /** Classes for the wrapper (width, placement). */
  className?: string
} & Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange' | 'onBlur' | 'onFocus' | 'onKeyDown' | 'className'
>) {
  const [draft, setDraft] = useState<string | null>(null)
  const [invalid, setInvalid] = useState(false)
  const messageId = useId()
  // The value still in use while the draft is invalid, so nothing changes silently.
  const kept = invalid ? format(value) : ''

  function commit() {
    // Leaving a field untouched never commits: its text is the rounded display of the value
    // (a pace shown as 5:28 may be 5:28.36), and re-reading it would quietly move the plan.
    if (draft === null || (!invalid && draft === format(value))) {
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

  const shown = draft ?? format(value)
  const message = typeof invalidMessage === 'function' ? invalidMessage(draft ?? '') : invalidMessage
  const showDisplay = Boolean(display) && draft === null && !invalid

  return (
    <span className={`relative ${fit ? 'inline-grid' : 'block'} ${className}`}>
      {/* A fitted field takes its width from an invisible copy of its text in the same type, so
          the dotted rule runs exactly as far as the figure (or the placeholder when empty). */}
      {/* A field with a readout (the finish clock) keeps the readout's box while it is edited
          (the readout just turns invisible and the field takes its place inside it), so the
          cell never jumps between the two. */}
      {display && (
        <span
          aria-hidden="true"
          className={`col-start-1 row-start-1 border-b-[1.5px] border-dotted pb-0.5 ${
            variant === 'clock' ? 'border-clock/70 text-clock' : 'border-ink/70 text-ink'
          } ${FIELD_VARIANT[variant]} ${showDisplay ? '' : 'invisible'}`}
        >
          {display(format(value))}
        </span>
      )}
      {fit && !display && (
        <span
          aria-hidden="true"
          // overflow-hidden drops the copy's min-content width, so a name longer than the
          // room left shrinks the field (and ellipsizes) instead of running under its neighbours.
          className={`invisible col-start-1 row-start-1 overflow-hidden pr-1 whitespace-pre ${FIELD_VARIANT[variant]}`}
        >
          {shown || inputProps.placeholder || ' '}
        </span>
      )}
      <input
        type="text"
        autoComplete="off"
        spellCheck={false}
        {...inputProps}
        // A fitted field must not push the column wider than its text (inputs default to ~20ch).
        size={fit ? 1 : inputProps.size}
        className={`${fieldClass(variant, invalid)} ${inputLayoutClass(
          Boolean(display),
          Boolean(fit),
        )} ${showDisplay ? 'opacity-0' : ''}`}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? messageId : undefined}
        value={shown}
        onFocus={(e) => {
          if (!invalid) setDraft(format(value))
          e.currentTarget.select()
        }}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            if (e.nativeEvent.isComposing || e.keyCode === 229) return
            // An unreadable value keeps the focus, so it can be fixed (or Escape) right there.
            if (draft !== null && parse(draft) === undefined) {
              e.preventDefault()
              setInvalid(true)
              return
            }
            e.currentTarget.blur()
          }
          if (e.key === 'Escape') {
            // Restores the value in use and stays in the field, so the keyboard keeps its place.
            // preventDefault() also stops an enclosing native <dialog> from cancelling on Escape.
            e.preventDefault()
            e.stopPropagation()
            setDraft(format(value))
            setInvalid(false)
            const input = e.currentTarget
            requestAnimationFrame(() => input.select())
          }
        }}
      />
      {invalid && !messageSlot && (
        <span
          id={messageId}
          role="alert"
          className="absolute top-full left-0 z-[1200] mt-1.5 border border-tape bg-white px-1.5 py-1 text-[11px] leading-snug whitespace-nowrap text-tape"
        >
          {message}
          {kept && (
            <span className="block text-gray-600">{t('Mientras tanto se usa {value}', { value: kept })}</span>
          )}
        </span>
      )}
      {invalid &&
        messageSlot &&
        createPortal(
          <p id={messageId} role="alert" className="text-[12px] leading-snug text-tape">
            {messageLabel && <span className="label-caps mr-2 text-[11px] text-ink">{messageLabel}</span>}
            {message}
            {kept && (
              <span className="text-gray-600"> · {t('Mientras tanto se usa {value}', { value: kept })}</span>
            )}
          </p>,
          messageSlot,
        )}
    </span>
  )
}
