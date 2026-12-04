import { LOCALE_KEY } from '../i18n/locale'

// Tests read the Spanish source texts, whatever the machine's time zone or language: files
// that run in jsdom have a window, so the locale would otherwise be detected (English on CI).
if (typeof localStorage !== 'undefined') localStorage.setItem(LOCALE_KEY, 'es')
