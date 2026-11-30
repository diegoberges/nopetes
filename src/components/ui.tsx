import type { ButtonHTMLAttributes } from 'react'

/** Small, quiet button used across the toolbar, timeline and inspector. `toggle` marks it as
 * an on/off control (a tool, a type), exposing `active` to assistive tech as aria-pressed. */
export function ToolButton({
  active = false,
  toggle = false,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; toggle?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={toggle ? active : undefined}
      {...props}
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs whitespace-nowrap pointer-coarse:min-h-9 pointer-coarse:px-3 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-40 ${
        active
          ? 'border-blue-600 bg-blue-600 text-white'
          : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
      } ${className}`}
    />
  )
}
