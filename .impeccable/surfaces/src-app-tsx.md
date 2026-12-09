---
version: 1
slug: 'src-app-tsx'
primary_target: 'src/App.tsx'
related_targets: []
---

# No Petes · planner (whole app)

Scope: the single-screen planner (top bar, map, Perfil/Plan band). Mode: Operate. Audience: one runner (road and trail) at a desk days before a race, light room; later prints a pace band and sends the plan to a Garmin. Task: load a route, set pace or finish time and start, mark zones and feeds, read when and in what conditions each point is reached. Constraints: light only; altimeter grade colours and green/orange pace and wind data colours are pinned by the user; must not read as an AI-generated tool or a fitness app.

## Direction contract

THESIS: Every stop of the plan is an aid-station placard: km, passage time and what is there, legible at arm's length. Refuses the category default of grey panels, rounded input boxes and one blue accent.

OWN-WORLD: Laminated-board white ground #fbfaf7 and ink #141414 over a single 11-step neutral ramp, no stray greys. Race-signage condensed grotesk (Archivo Narrow, caps, tabular figures) for every figure and label; Archivo for running text. Organiser barrier tape (red #d22630 with white diagonal stripes) marks selection and active state only. Hi-vis vest yellow #e4f53a sits only behind the one primary action; the finish time reads off a red seven-segment LED clock (#ff3b2f) on an ink cell. Square corners, 1px ink rules, no shadows on chrome.

STORY: The runner sees the finish time first, edits pace, time or start as filled-in figures on dotted rules, reads the course on a rich topographic map they can configure (relief, water, summits, shelters, wind, temperature and humidity), and reads the plan as a column of placards they can print or send to the watch.

FIRST VIEWPORT: 64px top bar: route name in condensed caps with a plain "CAMBIAR RUTA" text button, then Distancia, Desnivel, Ritmo objetivo, Salida as dotted-rule figures, Tiempo total as the LED finish clock on ink, Strava at right. Full-width saturated topo map (~60% height) with zoom top-left and a square "CAPAS DEL MAPA" card top-right. Bottom band: PERFIL | PLAN with tape underline, tools in condensed caps; on Plan, the sheet on the left with guide words "KM a – b A LA VISTA", the selected row wrapped in tape, and an "EL PLAN" column at right ending in the hi-vis EXPORTAR A GARMIN.

FORM: Mesa de avituallamiento (aid-station placard and barrier tape), position 7 of 7 on the grounded list, seed:58c8d45c6a6afdb2. Raises: one neutral ramp (exposure record); guide words for the range in view (lexicon); nothing disappears, it cancels: removed items show struck through in the undo notice (ticket wallet); fixed size hierarchy feed > summit > fountain on map and profile (star atlas).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved

- Contour lines are baked into OpenTopoMap; a separate contour toggle needs its own tile source.
