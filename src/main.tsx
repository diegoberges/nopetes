import 'leaflet/dist/leaflet.css'
import './index.css'

import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ThemeInit } from '../.flowbite-react/init'
import App from './App.tsx'
import { locale } from './i18n'
import { migrateStorageKeys } from './lib/migrateStorageKeys'

document.documentElement.lang = locale

// Before the first render, which reads the saved plan.
migrateStorageKeys()

// Promote the preloaded Google Fonts stylesheet without blocking initial render (CSP-safe: no inline onload).
const fontsLink = document.querySelector<HTMLLinkElement>('link[data-fonts-preload]')
if (fontsLink) fontsLink.rel = 'stylesheet'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeInit />
    <App />
    <Analytics />
    <SpeedInsights />
  </StrictMode>,
)
