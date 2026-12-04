import { createElement, Fragment, type ReactNode } from 'react'
import { en } from './en'
import { detectLocale, LOCALE_KEY, type Locale } from './locale'

export { LOCALES, type Locale } from './locale'

/** Every text of the UI, written in Spanish (the source language) and looked up in the English
 * dictionary when the page is in English. A key missing from `en` doesn't compile. */
export type MessageKey = keyof typeof en

type Vars = Record<string, string | number>

/** The page's language, fixed for the page's life: changing it reloads (see setLocale), so
 * module-level labels can be translated once. */
export const locale: Locale = detectLocale()

/** Keeps the choice for this browser and reloads in the new language. The plan lives in
 * localStorage, so nothing is lost. */
export function setLocale(next: Locale): void {
  if (next === locale) return
  try {
    localStorage.setItem(LOCALE_KEY, next)
  } catch {
    // Blocked storage: the choice wouldn't survive the reload, so stay as we are.
    return
  }
  window.location.reload()
}

function interpolate(text: string, vars?: Vars): string {
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match))
}

/** The text for `key` in the page's language, with `{name}` placeholders filled from `vars`. */
export function t(key: MessageKey, vars?: Vars): string {
  return interpolate(translate(key, locale), vars)
}

/** Same as t, in a given language (for tests and for the language switch's own labels). */
export function translate(key: MessageKey, to: Locale): string {
  return to === 'en' ? en[key] : key
}

/** A text with marked-up parts, such as "Empieza por el <b>ritmo</b>": each `<tag>…</tag>` is
 * rendered by the function given for that tag. Tags don't nest. */
export function rich(
  key: MessageKey,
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
