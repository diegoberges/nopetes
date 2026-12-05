import { createElement, Fragment, type ReactNode } from 'react'

type Vars = Record<string, string | number>

/** The app is Spanish-only. */
export const locale = 'es' as const

function interpolate(text: string, vars?: Vars): string {
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match))
}

/** Formats a Spanish UI string, filling `{name}` placeholders from `vars`. */
export function t(key: string, vars?: Vars): string {
  return interpolate(key, vars)
}

/** A text with marked-up parts, such as "Empieza por el <b>ritmo</b>": each `<tag>…</tag>` is
 * rendered by the function given for that tag. Tags don't nest. */
export function rich(
  key: string,
  tags: Record<string, (chunk: string) => ReactNode>,
  vars?: Vars,
): ReactNode {
  const text = t(key, vars)
  const parts: ReactNode[] = []
  const pattern = /<(\w+)>(.*?)<\/\1>/g
  let last = 0
  for (const match of text.matchAll(pattern)) {
    const [whole, tag, chunk] = match
    const index = match.index ?? 0
    if (index > last) parts.push(text.slice(last, index))
    const render = tags[tag]
    parts.push(render ? createElement(Fragment, { key: parts.length }, render(chunk)) : chunk)
    last = index + whole.length
  }
  if (last < text.length) parts.push(text.slice(last))
  return parts
}
