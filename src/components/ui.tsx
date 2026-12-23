import type { ButtonHTMLAttributes } from 'react'

function buttonLook(primary: boolean, active: boolean): string {
  if (primary) return 'border-ink bg-hivis text-ink hover:bg-[#d6e82c]'
  return active ? 'border-ink bg-ink text-white' : 'border-gray-300 bg-white text-ink hover:border-ink'
}

/** The world's button: condensed caps on a square 1px-ink frame. `toggle` marks an on/off
 * control (a tool, a type) and exposes `active` as aria-pressed; an active toggle is filled
 * with ink. `primary` is the one hi-vis action on a screen (Exportar a Garmin, Importar ruta). */
export function ToolButton({
  active = false,
  toggle = false,
  primary = false,
  className = '',
  ...props
}: Readonly<
  ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; toggle?: boolean; primary?: boolean }
>) {
  const look = buttonLook(primary, active)
  return (
    <button
      type="button"
      aria-pressed={toggle ? active : undefined}
      {...props}
      className={`label-caps inline-flex items-center gap-1.5 border px-2.5 py-1 text-[11px] whitespace-nowrap transition-colors pointer-coarse:min-h-11 pointer-coarse:px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-40 ${look} ${className}`}
    />
  )
}
