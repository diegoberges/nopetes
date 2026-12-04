# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primarily the author: a runner who races both road and trail and builds a pacing plan for
each race. Others may use it, but their needs do not drive decisions for now. The UI is in
Spanish and English: Spanish where Spanish is spoken (by the device's time zone), English
everywhere else, with an ES | EN switch. Spanish is the source language (`src/i18n`).

## Product Purpose

Turn a race course into a concrete, time-based race plan. Load the route (GPX file or a
planned Strava route), see it on a map and an elevation profile, set a global target pace,
add pace zones for specific stretches and feed stations (food/water), and get passage times
along the course that account for terrain and expected weather.

Success: the plan is built at a desk in the days before the race, and the result can be
carried to the race, shared with crew or pacers, or printed (sharing/printing is a goal, not
yet built).

## Positioning

A planner, not a tracker: it works forward from a course to a target, rather than analysing
runs after the fact. What sets it apart is combining, on one course, grade-adjusted passage
times (time is spread by terrain effort, not distance), per-km estimated weather and wind for
the race date, and editable pace zones and feed stations directly on the elevation profile.
No account or backend storage needed.

## Operating Context

- Used on a desktop browser, during planning sessions in the days before a race.
- Inputs: `.gpx` files, or routes from the user's Strava account (OAuth).
- Road and trail races are equally first-class (asphalt and topo map layers).
- Weather from Open-Meteo: forecast when the race is within ~16 days, otherwise the
  average for that day over the previous three years.

## Capabilities and Constraints

- Vite + React + TypeScript SPA, Tailwind CSS v4 + flowbite-react, Leaflet maps, custom SVG
  elevation profile with d3-scale/d3-array. Deployed on Vercel.
- All plan data lives in the browser (`localStorage`); no accounts, no database. The only
  server code is the Strava OAuth exchange (Vercel functions in `/api`).
- Free map tiles (OpenStreetMap, OpenTopoMap) suitable for personal/low volume use only.
- Strava login works only on `localhost` and the production domain, not on preview deploys.
- Terminology (UI, Spanish source; English in `src/i18n/en.ts`): ritmo (pace), zonas de ritmo, avituallamientos (feed stations),
  perfil de elevación, hora de salida.
- Undecided: how sharing/printing the plan works (export format, pace band, link).
- Undecided: whether mobile becomes a real usage context; currently desktop-first.

## Evidence on Hand

- Real routes come from the user's own GPX files and Strava routes; there are no
  testimonials, users, or benchmarks, and none should be invented.

## Product Principles

1. The plan is the product: every feature should make the race-day plan more accurate or
   easier to act on.
2. Terrain and conditions are first-class: times reflect grade and weather, not flat-pace
   arithmetic.
3. Edit on the course itself: zones, feeds and times are set where they happen, on the map
   and profile.
4. Private and lightweight: no account required, data stays in the browser.
5. Road and trail get equal care; neither is a bolt-on.
