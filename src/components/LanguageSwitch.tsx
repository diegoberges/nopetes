import { locale, LOCALES, setLocale, t, type Locale } from '../i18n'
import { segmentClass } from './fieldStyles'

/** Each language named in itself, so it can be found by someone who can't read the other. */
const NATIVE_NAME: Record<Locale, string> = { es: 'Español', en: 'English' }

/** ES | EN in the app's segmented style. The language comes from where you are; this changes
 * it by hand (remembered in this browser; the page reloads, the plan is kept). */
export function LanguageSwitch() {
  return (
    <div className="flex" role="group" aria-label={t('Idioma')}>
      {LOCALES.map((l) => {
        const active = l === locale
        return (
          <button
            key={l}
            type="button"
            lang={l}
            aria-pressed={active}
            aria-label={NATIVE_NAME[l]}
            title={NATIVE_NAME[l]}
            onClick={() => setLocale(l)}
            className={`${segmentClass(active)} px-1.5`}
          >
            {l.toUpperCase()}
          </button>
        )
      })}
    </div>
  )
}
