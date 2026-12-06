import 'leaflet/dist/leaflet.css'
import './index.css'

import { Analytics } from '@vercel/analytics/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ThemeInit } from '../.flowbite-react/init'
import App from './App.tsx'
import { locale } from './i18n'

document.documentElement.lang = locale

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeInit />
    <App />
    <Analytics />
  </StrictMode>,
)
