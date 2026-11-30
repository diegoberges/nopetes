/** Arrow pointing where the wind blows TO (meteorological direction is where it comes FROM). */
export function WindArrow({
  from,
  className = 'h-3.5 w-3.5',
}: Readonly<{ from: number; className?: string }>) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      style={{ transform: `rotate(${from + 180}deg)` }}
      aria-hidden="true"
    >
      <path d="M12 3 L18 15 L12 12 L6 15 Z" fill="currentColor" />
      <path d="M12 12 V21" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    </svg>
  )
}
