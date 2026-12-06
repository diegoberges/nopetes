/** A seven-segment LED readout, like the digital clock over a finish line: lit segments in the
 * current colour, the unlit ones faintly behind them, slightly slanted. Draws digits, ':' and
 * '-' (the middle bar); anything else is a blank cell. */

const SEGMENTS: Record<string, string> = {
  '0': 'abcdef',
  '1': 'bc',
  '2': 'abdeg',
  '3': 'abcdg',
  '4': 'bcfg',
  '5': 'acdfg',
  '6': 'acdefg',
  '7': 'abc',
  '8': 'abcdefg',
  '9': 'abcdfg',
  '-': 'g',
}

const DIGIT_W = 12
const COLON_W = 5
const H = 20

/** Horizontal segment centred on y, from x 1.4 to 8.6 within the cell. */
function hSeg(x: number, y: number): string {
  return `${x + 1.4},${y} ${x + 2.4},${y - 1} ${x + 7.6},${y - 1} ${x + 8.6},${y} ${x + 7.6},${y + 1} ${x + 2.4},${y + 1}`
}

/** Vertical segment centred on cx, from y1 to y2. */
function vSeg(cx: number, y1: number, y2: number): string {
  return `${cx},${y1 + 0.4} ${cx + 1},${y1 + 1.4} ${cx + 1},${y2 - 1.4} ${cx},${y2 - 0.4} ${cx - 1},${y2 - 1.4} ${cx - 1},${y1 + 1.4}`
}

function digitSegments(x: number): Record<string, string> {
  return {
    a: hSeg(x, 1),
    g: hSeg(x, 10),
    d: hSeg(x, 19),
    f: vSeg(x + 1, 1, 10),
    b: vSeg(x + 9, 1, 10),
    e: vSeg(x + 1, 10, 19),
    c: vSeg(x + 9, 10, 19),
  }
}

export function SegmentDisplay({ text, className = '' }: Readonly<{ text: string; className?: string }>) {
  let x = 0
  const cells = [...text].map((ch) => {
    // Each cell sits at a fixed x offset, which is a stable identity for it.
    const key = x
    if (ch === ':') {
      const cx = x + COLON_W / 2
      x += COLON_W
      return (
        <g key={key}>
          <rect x={cx - 1} y={5.5} width={2} height={2} />
          <rect x={cx - 1} y={12.5} width={2} height={2} />
        </g>
      )
    }
    const segs = digitSegments(x)
    const lit = SEGMENTS[ch] ?? ''
    x += DIGIT_W
    return (
      <g key={key}>
        {Object.entries(segs).map(([name, points]) => (
          <polygon key={name} points={points} opacity={lit.includes(name) ? 1 : 0.13} />
        ))}
      </g>
    )
  })
  const width = x + 2
  return (
    <svg
      viewBox={`-1 0 ${width} ${H}`}
      // Height follows the font size; the width follows from the cells.
      style={{ height: '1em', width: `${width / H}em` }}
      className={`block overflow-visible fill-current ${className}`}
      aria-hidden="true"
    >
      <g transform="skewX(-6) translate(1 0)">{cells}</g>
    </svg>
  )
}
