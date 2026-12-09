/** The world's editable figure: no box, a figure written on a dotted rule, like a filled-in
 * form on a laminated aid-station sheet. The rule turns solid ink on focus and tape red when
 * the value can't be read. */
export const FIELD_VARIANT = {
  /** Top-bar editable plan title. */
  display: 'label-caps text-base leading-tight tracking-[0.04em] text-ellipsis sm:text-xl',
  /** The finish time: LED-red digits on the ink panel of a finish clock. */
  clock: 'font-mono text-2xl leading-none font-bold tracking-wide',
  /** Top-bar figures (pace, start time). */
  figure: 'font-mono text-lg leading-tight font-semibold',
  /** Inspector fields. */
  field: 'font-mono text-base leading-tight font-semibold',
  /** Free text (notes). */
  text: 'font-sans text-sm leading-tight',
} as const

export type FieldVariant = keyof typeof FIELD_VARIANT

export function fieldClass(variant: FieldVariant, invalid = false): string {
  const ink =
    variant === 'clock'
      ? 'field-clock text-clock caret-clock placeholder:text-board/30 border-clock/70 focus:border-clock focus-visible:outline-clock'
      : 'text-ink placeholder:text-gray-500 placeholder:font-normal border-ink/70 focus:border-ink focus-visible:outline-ink'
  return `block w-full min-w-0 appearance-none rounded-none border-0 border-b-[1.5px] border-dotted bg-transparent px-0 pt-0 pb-0.5 tabular-nums focus:border-solid focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus:ring-0 ${
    invalid ? 'border-tape border-solid' : ''
  } ${ink} ${FIELD_VARIANT[variant]}`
}

/** A segmented switch (Asfalto | Trail, ES | EN, 1 | 2 | 5, 30 | 60): plain caps, the active
 * segment underlined in 2px ink. Barrier tape (`tape: true`) is reserved for the band's
 * Perfil | Plan tabs and active chrome panels so tape never marks six things at once. */
export function segmentClass(active: boolean, { tape = false }: { tape?: boolean } = {}): string {
  const mark = tape
    ? 'after:tape after:absolute after:inset-x-1 after:-bottom-px after:h-1 pointer-coarse:after:bottom-2'
    : 'after:absolute after:inset-x-1 after:-bottom-px after:h-0.5 after:bg-ink'
  return `label-caps relative px-2.5 py-1.5 text-[11px] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink pointer-coarse:min-h-11 pointer-coarse:min-w-11 pointer-coarse:py-2 ${
    active ? `text-ink ${mark}` : 'text-gray-600 hover:text-ink'
  }`
}

/** Inline text action in chrome ("Mis planes", "Cambiar ruta"): clean at rest (no black bar
 * competing with active tape), and underlined with the same 4px barrier tape while its panel is open. */
export function actionUnderlineClass(active: boolean, { danger = false }: { danger?: boolean } = {}): string {
  if (active)
    return 'relative block pb-1 after:tape after:absolute after:inset-x-0 after:-bottom-px after:h-1'
  if (danger) {
    return 'relative block pb-1 after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-tape group-hover:after:bg-ink'
  }
  return 'relative block pb-1 group-hover:text-tape'
}
