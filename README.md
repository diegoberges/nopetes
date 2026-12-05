# No Petes

**Planifica el ritmo de tu próxima carrera para llegar entero a meta.**

[Abrir la app en nopetes.vercel.app](https://nopetes.vercel.app)

No Petes convierte cualquier recorrido (asfalto o trail) en un **plan de carrera realista**: tiempos de paso ajustados por desnivel, meteo estimada kilómetro a kilómetro, zonas de ritmo editables sobre el perfil, avituallamientos y exportación lista para el reloj o para imprimir.

---

## Cómo funciona

```mermaid
flowchart LR
    A["1. Carga tu ruta<br/>.gpx o Strava"] --> B["2. Fija ritmo y salida<br/>Ajustado por desnivel"]
    B --> C["3. Afina sobre el perfil<br/>Zonas, nutrición y meteo"]
    C --> D["4. Llévalo a carrera<br/>Garmin (.tcx), hoja o nube"]
```

## Qué puedes hacer

| Bloque                                 | Qué resuelve                                                                                                                                                    |
| :------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Rutas (.gpx y Strava)**              | Arrastra un archivo `.gpx` en cualquier parte de la página o importa directamente tus rutas guardadas de Strava.                                                |
| **Mapa interactivo (Asfalto / Trail)** | Cambia entre capas de calle y mapa topográfico, inspecciona fuentes de agua cercanas y localiza cada punto del recorrido.                                       |
| **Perfil de elevación vivo**           | Dibuja **zonas de ritmo** específicas (subidas, bajadas, tramos técnicos) y marca **avituallamientos** (comida, agua, geles) directamente sobre el perfil.      |
| **Ritmo ajustado al terreno**          | Reparte el tiempo objetivo según el esfuerzo real de la pendiente, no con una media plana irreal.                                                               |
| **Meteo y viento por kilómetro**       | Estima temperatura, humedad y viento para la fecha y hora de salida (previsión si falta menos de ~16 días; histórico de los últimos 3 años si es más adelante). |
| **Hoja de plan y exportación**         | Tabla de tiempos de paso por parciales, exportación a **Garmin (`.tcx`)** e impresión de hoja de carrera.                                                       |
| **Privado o guardado en la nube**      | Funciona al instante sin cuenta (todo en `localStorage`). Si conectas Strava, puedes guardar, duplicar y gestionar varios planes en la nube.                    |

---

## Stack técnico

- **Frontend:** [Vite](https://vite.dev) + React 19 + TypeScript + [Tailwind CSS v4](https://tailwindcss.com) + [flowbite-react](https://flowbite-react.com)
- **Mapas:** [Leaflet](https://leafletjs.com) / [react-leaflet](https://react-leaflet.js.org) + MapLibre GL con capas de asfalto y topográfico (OpenStreetMap / OpenTopoMap, sin API key)
- **Perfil y cálculo:** SVG propio + `d3-scale` / `d3-array` para el perfil de elevación, zonas de ritmo y marcadores
- **Meteorología:** [Open-Meteo](https://open-meteo.com) (sin API key), consultado desde el navegador para la fecha y hora de salida
- **Backend y persistencia:** Funciones serverless en `/api` (Vercel), `iron-session` para OAuth de Strava y [Supabase](https://supabase.com) para guardar múltiples planes por atleta

> Aviso: los tiles gratuitos de OpenStreetMap/OpenTopoMap están pensados para uso personal o bajo volumen. Si el tráfico creciera de forma importante, convendría migrar a un proveedor dedicado (MapTiler, Thunderforest, Stadia Maps).

## Desarrollo local

```bash
npm install
cp .env.example .env         # rellena STRAVA_CLIENT_ID / STRAVA_CLIENT_SECRET / SESSION_SECRET / SUPABASE_*
npm run dev:vercel           # vercel dev en http://localhost:3000 — SPA + funciones /api
```

- `npm run dev` arranca solo el frontend con Vite (más rápido, pero sin las rutas `/api/*`).
- `vercel dev` requiere haber hecho `vercel login` y `vercel link` una vez.
- Para que el login de Strava funcione en local, registra una app en [strava.com/settings/api](https://www.strava.com/settings/api) con **Authorization Callback Domain = `localhost`**.

## Calidad y CI

```bash
npm run lint           # oxlint (falla también con warnings)
npm run format         # formatea con Prettier
npm run format:check   # comprueba el formato sin tocar nada
npm test               # tests unitarios (Vitest)
npm run test:coverage  # tests + cobertura en coverage/
```

La CI (`.github/workflows/ci.yml`) ejecuta lint, formato, tests con cobertura y build en cada PR y en cada push a `main`.

## Build y despliegue

```bash
npm run build
npm run preview
```

Desplegado en [Vercel](https://vercel.com) (`https://nopetes.vercel.app`) con las variables de entorno `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET`, `SESSION_SECRET`, `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`.

**Limitación conocida:** el callback domain de Strava es un dominio fijo, así que el login con Strava funciona en `localhost` y en el dominio de producción, pero no en los dominios aleatorios de los _preview deployments_ de Vercel.
