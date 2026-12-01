---
name: Run Planification
description: A personal race notebook laid over the course itself, with a map, an elevation profile and the plan written on top.
colors:
  route-blue: '#2563eb'
  route-blue-deep: '#1d4ed8'
  route-blue-soft: '#3b82f6'
  pace-faster: '#22c55e'
  pace-faster-ink: '#15803d'
  pace-slower: '#f97316'
  pace-slower-ink: '#c2410c'
  pace-even: '#94a3b8'
  pace-even-ink: '#475569'
  wind-head: '#ea580c'
  wind-tail: '#16a34a'
  wind-cross: '#64748b'
  feed-food: '#f59e0b'
  feed-drink: '#0ea5e9'
  feed-food-ink: '#b45309'
  feed-drink-ink: '#0369a1'
  route-slate: '#475569'
  warning-red: '#dc2626'
  strava-orange: '#fc4c02'
  paper: '#f9fafb'
  sheet: '#ffffff'
  hairline: '#e5e7eb'
  field-edge: '#d1d5db'
  pencil: '#9ca3af'
  graphite: '#6b7280'
  ink: '#111827'
  grade-steep-descent: '#4f86c6'
  grade-descent: '#a8c8ea'
  grade-flat: '#e6e4df'
  grade-gentle: '#f4d03f'
  grade-moderate: '#f39c34'
  grade-hard: '#e0442c'
  grade-very-hard: '#9e1c1c'
  grade-steep: '#1c1917'
typography:
  title:
    fontFamily: 'ui-sans-serif, system-ui, sans-serif'
    fontSize: '0.875rem'
    fontWeight: 600
    lineHeight: 1.43
  body:
    fontFamily: 'ui-sans-serif, system-ui, sans-serif'
    fontSize: '0.75rem'
    fontWeight: 400
    lineHeight: 1.33
  label:
    fontFamily: 'ui-sans-serif, system-ui, sans-serif'
    fontSize: '11px'
    fontWeight: 400
  figure:
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace'
    fontSize: '0.875rem'
    fontWeight: 400
    fontFeature: 'tnum'
  figure-hero:
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace'
    fontSize: '1.125rem'
    fontWeight: 600
    lineHeight: 1.25
    fontFeature: 'tnum'
  axis:
    fontFamily: 'ui-sans-serif, system-ui, sans-serif'
    fontSize: '10px'
    fontWeight: 400
rounded:
  swatch: '2px'
  sm: '4px'
  md: '6px'
  lg: '8px'
  full: '9999px'
spacing:
  xs: '4px'
  sm: '8px'
  md: '12px'
  lg: '16px'
  xl: '24px'
components:
  tool-button:
    backgroundColor: '{colors.sheet}'
    textColor: '#374151'
    typography: '{typography.body}'
    rounded: '{rounded.md}'
    padding: '4px 10px'
  tool-button-hover:
    backgroundColor: '{colors.paper}'
  tool-button-active:
    backgroundColor: '{colors.route-blue}'
    textColor: '{colors.sheet}'
    rounded: '{rounded.md}'
    padding: '4px 10px'
  input-field:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.ink}'
    typography: '{typography.figure}'
    rounded: '{rounded.lg}'
    padding: '4px 8px'
  inspector-panel:
    backgroundColor: '{colors.sheet}'
    textColor: '{colors.ink}'
    rounded: '{rounded.lg}'
    padding: '12px'
    width: '288px'
  map-style-switch:
    backgroundColor: '{colors.sheet}'
    textColor: '{colors.graphite}'
    rounded: '{rounded.md}'
    padding: '2px'
  strava-connect:
    backgroundColor: '{colors.strava-orange}'
    textColor: '{colors.sheet}'
    rounded: '{rounded.md}'
    padding: '4px 10px'
  top-bar:
    backgroundColor: '{colors.sheet}'
    textColor: '{colors.ink}'
    height: '56px'
    padding: '8px 16px'
---

# Design System: Run Planification

## Overview

**Creative North Star: "The Race Notebook"**

Run Planification is the notebook a runner fills in before a race: the course drawn full-size, the elevation profile underneath, and the plan (pace zones, feed stations, passage times, wind) written straight onto it in a small, careful hand. The terrain is the page; the interface is the margin. A full-bleed map takes the top of the screen, a fixed timeline band holds the profile at the bottom, and a thin top bar carries the race's headline numbers. Nothing sits between the runner and the course except what they wrote there.

The system is neutral grey with one ink colour, Route Blue, for the things the user is acting on: the selected tool, the hovered point, the estimated finish time. All other colour is semantic and reserved for plan data. Green and orange show faster or slower than target pace, and headwind or tailwind; amber and sky mark food and water. Figures are always set in tabular monospace so times and paces read like a split sheet. The app is light only: a calm white page where colour belongs to the data, with the terrain itself (grade) coloured in the altimeter ramp on the profile.

The user wants the controls to feel **friendly and clear**: approachable and easy to read, not a pro instrument panel. Today's controls are compact (12px text, tight padding). New or reworked controls should lean toward readable sizes, explicit labels and some breathing room, while still giving way to the map and profile. Confirmed rejections: no fitness-app marketing look, and no decoration.

**Key Characteristics:**

- The course is the canvas: full-bleed map above, elevation timeline below, UI only in the margins.
- White, light-only page with quiet grey chrome and a single blue accent for interaction and focus.
- Colour beyond blue is data: grade (altimeter ramp), pace comparison, wind, feed type.
- Numbers in tabular monospace; words in the system sans.
- Flat at rest; only floating panels over the map get a shadow.
- Spanish-language UI, short labels, help in `title` tooltips.

## Colors

A cool, near-colourless grey sheet with one ink blue for action, plus a small data vocabulary in green, orange, amber and sky.

### Primary

- **Route Blue** (`route-blue`): the one interactive accent. Active tool buttons, the primary "Importar ruta" call, the hover crosshair and its dot on the profile, the selected-marker ring on the map, focus rings, the zone-draft rectangle (at 20% fill), and the estimated-finish figure in the top bar. `route-blue-deep` sets the finish time; `route-blue-soft` is the lighter blue of the clock-time marks on the profile.

### Secondary (data semantics, not decoration)

- **Faster Green** (`pace-faster`, ink `pace-faster-ink`): a pace zone faster than target, shown on the profile as a 6px solid strip along the top with a 1.5px full-height outline and a near-clear fill (5%, 12% when selected), and dark-green label text.
- **Slower Orange** (`pace-slower`, ink `pace-slower-ink`): a pace zone slower than target.
- **Even Slate** (`pace-even`, ink `pace-even-ink`): a zone at target pace, or with no target set.
- **Headwind Orange** (`wind-head`) / **Tailwind Green** (`wind-tail`) / **Crosswind Slate** (`wind-cross`): wind arrows on the map and the profile's wind lane, plus the "de cara / a favor / lateral" labels. On the map each arrow sits on a small white disc, so it never blends into the grade colours of the route underneath.
- **Altimeter ramp** (`grade-steep-descent` → `grade-steep`): the grade colours every race profile uses, measured over a 250 m window. Descents are blue (below −8 % and −8 to −3 %), the flat is light grey, and climbs go yellow (3–6 %), orange (6–9 %), red (9–12 %), dark red (12–15 %) and black (above 15 %). It fills the area under the elevation profile and draws the route on the map in the same colours (with a darker variant per band for the line, and slate for the flat), so each climb can be found on the course. The legend labels every band and sits in the timeline toolbar.
- **Banana Amber** (`feed-food`) and **Water Sky** (`feed-drink`): food and drink feed markers. Pins are filled with the colour and carry a white icon (a banana, a drop) drawn on the app's 16px icon grid. On white, the icon uses the darker ink (`feed-food-ink`, `feed-drink-ink`). No emoji: icons are authored SVG (`icons.tsx`), filled for feeds and with a 1.75px round stroke for actions such as close.

### Tertiary

- **Strava Orange** (`strava-orange`): a third-party brand colour, used only for Strava. The connect button is solid orange only while no route is loaded, when importing is the next step. With a route loaded it becomes a plain tool button with an orange logo. It is never used as a general accent.
- **Warning Red** (`warning-red`): destructive text actions ("Eliminar") and weather error status.

### Neutral

- **Paper** (`paper`): the input fill and hover tint.
- **Sheet** (`sheet`): the page, top bar, timeline band, panels and tool buttons. The app is white.
- **Hairline** (`hairline`): every divider and panel border (1px).
- **Field Edge** (`field-edge`): input borders.
- **Pencil** (`pencil`): placeholder hints, readout labels, empty-state copy.
- **Graphite** (`graphite`): secondary labels (`dt`), the elevation line and area, and units.
- **Ink** (`ink`): primary text and figures.
- **Route Slate** (`route-slate`): the course line on the map, drawn 4px wide over a 7px white casing.

### Named Rules

**The One Ink Rule.** Route Blue means "this is what you're acting on". It never decorates, and no second accent may compete with it.

**The Data Colour Rule.** Green, orange, amber, sky and the altimeter ramp belong to plan data (pace, wind, feeds, grade) and keep the same meaning everywhere: map, profile, inspector and hover card. Faster or tailwind is always green, slower or headwind always orange. Grade is the altimeter ramp, read as bands on the profile and on the route, never as a single accent.

**The Calm Page Rule.** The app is light only, on a white page: no dark theme. Chrome stays grey and quiet, the road map is desaturated (`saturate(0.6)`), the topographic maps keep their colours because the relief is the point, and colour appears where there is data the runner is working on.

**The Profile Owns Pace Rule.** Pace zones are drawn only on the elevation profile and the plan sheet, never on the map. The map shows course, feeds and wind (arrows), so green and orange there always mean wind.

## Typography

**Body Font:** the system sans (`ui-sans-serif, system-ui`), Tailwind's default stack.
**Figure Font:** the system monospace (`ui-monospace, SFMono-Regular, Menlo`) with tabular numerals.

**Character:** a plain, native sans for words, paired with a monospaced split-sheet face for every time, pace, distance and altitude. The pairing makes numbers line up and read as measurements.

### Hierarchy

- **Title** (600, 14px): the route name and inspector panel titles.
- **Figure Hero** (mono 600, 18px): the estimated finish time. It is the single largest number on screen.
- **Figure** (mono 400, 12–14px, tabular): every stat, pace, clock time, input value and hover readout.
- **Body** (400–500, 12px): controls, hints and toolbar text.
- **Label** (400, 11px, Graphite): `dt` labels above figures and field labels in the inspector.
- **Axis** (10px, Pencil): profile axis ticks and time marks.

### Named Rules

**The Split Sheet Rule.** Any value a runner would read off a pace band (time, pace, km, metres, °C, km/h) uses the tabular monospace. Words never do.

**The One Big Number Rule.** Only the estimated finish time is set large. Every other figure stays at body or label size.

## Layout

A full-viewport, three-band column (`100dvh`, no page scroll):

1. **Top bar** (min 56px): the route's name on the left, which is also the control to change it, the plan figures in a `dl` (distance, ascent, target pace, start, total time, average pace), and actions plus the Strava account on the right, after a hairline divider. From 1400px it is one row. Below that, the title and actions share the first row and the figures take the second. Distance and ascent drop out below `md`, and average pace below `lg`. On a phone the total time comes first, and the Strava account hides once a route is loaded (it stays in the import panel).
2. **Map** (flexible): Leaflet, full-bleed. Overlays float in its corners: zoom top-left, the Asfalto/Trail switch top-right, the inspector top-right below the bar, and the wind legend bottom-left above the credits. The point card sits above the hovered point and flips below or to the side near the edges.
3. **Timeline** (`clamp(220px, 34vh, 340px)` on Perfil, taller on Plan; `clamp(260px, 46dvh, 420px)` on a phone, where the plan is what you check): a toolbar row (Perfil | Plan, tools, terrain toggle, legend, "?"), a fixed status line, then the SVG elevation profile filling the rest, with a wind lane when weather is loaded.

Spacing follows Tailwind's 4px grid. Gaps of 4–8px sit inside controls, 12–16px between groups, and 24px between top-bar stats (12px on a phone). Desktop is the main use. On a phone the same three bands stay: the plan sheet drops Acumulado and Meteo, the status line keeps km, grade, passage and pace, the tile credits shrink to 11px without Leaflet's prefix, and buttons grow to a 36px touch height on coarse pointers.

**The Course-First Rule.** The map and profile get all space not needed for a control. UI goes in bars and floating corners, never in sidebars that shrink the course.

## Elevation & Depth

Flat by default. Bars and bands are separated by 1px hairlines, not shadows. Depth appears only on things floating over the map:

### Shadow Vocabulary

- **Float** (`box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)` plus `backdrop-filter: blur(8px)` on a 95% sheet): the inspector panel and the import panel.
- **Map card** (`box-shadow: 0 4px 12px rgb(0 0 0 / 0.15)`): the hover point card on the route.
- **Lift** (`box-shadow: 0 1px 2px rgb(0 0 0 / 0.05)`): the map-style switch.
- **Pin** (`box-shadow: 0 1px 3px rgba(0,0,0,.35)`; selected: `0 0 0 3px #fff, 0 0 0 5px #2563eb`): feed markers on the map.

**The Flat Page Rule.** Anything attached to the page (top bar, timeline, toolbar) has no shadow. Only overlays on the map float.

## Shapes

Gently rounded, never pill-shaped except for avatars and markers. Inputs and panels use 8px corners, buttons and the segmented switch 6px, small icon buttons 4px, and colour swatches 2px. Borders are 1px hairlines throughout. Feed markers and the hover dot are circles. Pace zones are square-cornered bands that run the full height of the profile, with draggable 1px edges.

## Components

### Buttons

Discreet but clear. Compact today; new buttons should favour legibility.

- **Shape:** gently rounded (6px), 1px border.
- **Tool button (default):** Sheet background, Hairline border, grey-700 text, 12px medium, padding 4px 10px, optional leading icon or swatch. Hover changes the fill to Paper. On coarse pointers it grows to a 36px touch height, as do the segmented controls.
- **Tool button (active):** Route Blue fill and border with white text. This marks the armed tool or the primary call.
- **Disabled:** 40% opacity with a not-allowed cursor.
- **Text action:** red 12px medium text with an underline on hover. Used for "Eliminar".
- **Strava connect:** with no route, Strava Orange fill, white semibold text and logo, brighter on hover. With a route loaded, a plain tool button (Sheet, Hairline border, grey-700 text) with the orange logo.

### Inputs / Fields

- **Style:** Paper fill, 1px Field Edge border, 8px corners, 12px tabular monospace for values, short placeholders that show the format ("5:30", "08:30").
- **Focus:** the border and ring turn Route Blue.
- **Commit model:** values commit on blur or Enter (`CommitInput`), not on every keystroke.

### Inspector panel

A floating card that appears when a zone or marker is selected: 288px wide, 95% Sheet with blur, Float shadow, 8px corners. It has a header (14px title plus a close icon), a body of labelled fields and figures (12px padding, 12px gaps) and a footer with the destructive text action. The title names the item like its plan-sheet row: "Zona 7:00 · km 6.1–10.8", "Agua · km 8.4". In a zone, the figures that answer "when" (Duración, "Entras → sales" as clock times when there is a race start) come right after the pace, before the terrain explanation and the note. The body scrolls if the card would leave the map. On a phone it becomes a sheet docked to the bottom of the screen (up to 70% of the height, rounded top corners, an upward shadow), drawn over the band so close and delete stay within reach of the thumb.

### Map-style switch

A segmented control in the map's top-right corner. A 6px-cornered Sheet container with a 2px inset holds two 4px-cornered segments: "Asfalto" (OpenStreetMap, muted) and "Trail" (OpenTopoMap with Esri's world hillshade multiplied over it at 45%). The active segment is filled with Ink and white text. It is neutral, not Route Blue, because it sets a view rather than starting an action. Inactive segments darken their text on hover.

### Top-bar stat

A `dt`/`dd` pair: an 11px Graphite label above a tabular figure. The one emphasised figure, "Tiempo total", uses Figure Hero in Route Blue and is an editable field: typing a finish time ("1:45", "3h30", "45:30", read by what makes sense for the route's distance) sets the target pace that gives it, with zones keeping their own pace. Typing a pace updates the total the same way. There is one pace field (Ritmo objetivo) and no separate average: pace and total are the two editable sides of the same plan. The route is changed from its own name: the title at the top left is a quiet button (name plus a chevron, grey hover fill) that opens the import panel right under it, with "Quitar ruta" in the panel's footer. There is no separate route button; before any route, "Importar ruta" is the one filled action at the top right.

### Elevation timeline (signature)

The plan's main editing surface. The elevation is a slate line (1.5px, `route-slate`) over an area filled with the altimeter ramp by grade, softened to 55% at rest so the plan on top leads (the block under the cursor shows at full strength; print keeps full colour), in calm blocks: every block is at least 200 m and 12px wide, and shorter wiggles fold into the neighbour with the closest grade. Pace zones are drawn on top of the terrain without tinting it: a 6px strip along the top, a 1.5px full-height outline and a near-clear fill (5%, 12% when selected), coloured by the Data Colour Rule, with their pace as a label (white halo) in the zone's ink colour. The grade legend sits in the toolbar. A fixed 24px status line sits between the toolbar and the profile, so hovering never resizes the profile. It holds the hover readout (km, alt, `pend`, tiempo, hora, ritmo aquí, weather) or, when idle, the next step: set a pace or total time, then mark the first zone or feed, then a reminder of the shortcuts. An armed tool's hint shows there in Route Blue. Zone edges show a small white grip on hover and on the selected zone. The profile is keyboard-operable: arrows move the crosshair (Shift for 1 km), Enter places the armed tool (twice for a zone) or opens what's under it. Feed pins sit on top, and clock-time ticks run along the profile in graphite, so blue stays for the cursor. The optional wind lane runs along the bottom. Hovering draws a Route Blue crosshair with a dot, mirrored on the map, and fills the readout row. Tools are armed from the toolbar and used directly on the profile: drag for a zone, click for a feed. On touch, a tap or drag moves the crosshair and fills the readout (it stays after the finger lifts and clears with a tap on the map); zones and feeds open on click rather than on press, so the tap never lands in the sheet that opens under the finger; the hints speak of tapping, and keyboard shortcuts are hidden. Below 1024px the grade legend becomes a compact strip read from "bajada" to "subida", each swatch still named on hover and for screen readers.

### Band tabs (Perfil | Plan)

The timeline band switches between the editable profile and the plan sheet. A neutral segmented control (like Asfalto/Trail) sits at the start of the toolbar: Ink fill for the active tab, arrow keys to switch. It is a view switch, so it never uses Route Blue. The last tab is remembered per browser.

### Plan sheet (signature)

The plan written out: one row per feed, zone boundary and split, plus start and finish. Splits default to every km up to a half marathon and every 5 km beyond, and a neutral "Parciales cada 1 · 2 · 5 km" segmented control overrides that, remembered per route. Meteo reads `18° · 72 % · 9 km/h de cara`. Columns are km, Hora (hero: Ink, semibold), Hito (what the row is, right after when you get there), Acumulado, Ritmo tramo, Desnivel tramo and Meteo. On a phone Acumulado, Ritmo tramo and Meteo drop out. The Plan tab is taller than the profile (`clamp(280px, 52vh, 560px)`) and the map shrinks to make room, since the plan is what you came to read. Climb is in red ink (`#b42318`) and descent in blue ink (`#2f6db3`), the text-safe versions of the altimeter ramp. Hito marks reuse the data colours: feed icons in their ink, zone squares in their pace colour, a dashed square for the end of a zone. The table is capped at 72rem (1152px) so it reads as a sheet rather than stretching across a wide screen. The header is sticky over a scrolling body, rows are separated by hairlines, and hovering a row moves the crosshair on the map. Rows with a zone or feed are focusable and open the inspector. Actions (Copiar texto, Imprimir hoja, Imprimir pace band, Exportar a Garmin) sit at the right of the toolbar. The first three are plain tool buttons. Exportar a Garmin is the primary action, filled in Route Blue, since the plan ends up on the watch you race with. It is disabled, with a tooltip explaining why, until there is a target pace.

### Print documents

Printing replaces the app with a print-only document. The A4 sheet has the title, a facts line in mono, a small static profile with terrain, zones and feeds, and the full table. The pace band is a 58 mm strip with a 1px Ink border and only km, passage time (12pt semibold mono) and elapsed time, with feeds and zone starts noted in small sans.

### Zone pace wording

A zone's pace is its average ("Ritmo medio de la zona"). With "Ajustar ritmo al desnivel" on, the inspector says the range you will actually run inside it ("irás entre 5:10 y 11:08 /km según la pendiente") and that the zone takes the same time as at its average. Everywhere a pace belongs to a single point it is "ritmo aquí".

### Undo notice

A small Sheet card with Map card shadow, centred near the bottom of the map above the attribution. It shows a short past-tense message ("Zona eliminada", "Ruta cambiada: se mantienen 2 zonas y 1 avituallamiento"), a "Deshacer" text button in Route Blue and a close icon. It dismisses itself after 6 s and is announced politely to screen readers. Every change to the route or plan can be undone (Cmd/Ctrl+Z as well), so destructive actions ("Eliminar", "Quitar ruta", Delete key) never ask for confirmation.

### Field errors

A value that can't be parsed stays in the field instead of being discarded. The field turns to the failure style, and a small white tag with a red-200 border and red-700 text under it says how to write the value ("Usa min:seg por km, como 5:30", "Usa HH:MM, como 08:30"). A second grey line says which value is still in use ("Mientras tanto se usa 6:00"), so the totals never change silently. Escape restores the previous value.

### First steps (no route)

Before any route is loaded, the band shows three numbered steps in a row: load the route, set a pace or time, then mark zones and feeds and take the plan away. Each has an Ink title and a Graphite line, with the number in mono Route Blue because the order is the information. The steps sit near the top of the band, not floating in its middle. On a first visit on desktop the import panel opens by itself and the top bar's "Importar ruta" hides while it is open; on a phone the panel stays closed (as a sheet it would cover the steps) and the steps' own "Importar ruta" button is the only one. A `.gpx` can be dropped anywhere on the page; a dashed Route Blue frame says what will happen, and over an existing route it works like changing the route from its name.

### Import panel

Opens on the GPX file (the path that needs no account) unless Strava is connected, then on your Strava routes. The two sources switch in the app's neutral segmented control. The file source is a large dashed box that is itself the picker ("Elige un archivo .gpx · o suéltalo en cualquier parte de la página"). While the panel is open with no route yet, the top bar's Strava button hides, so only one place asks. With a route loaded, the panel's footer holds "Quitar ruta". The panel is never taller than the map (its body scrolls, the Strava search stays pinned at the top) and on a phone it docks to the bottom of the screen as a sheet, like the inspector. With more than eight Strava routes a search box filters them by name, ignoring case and accents. If the athlete didn't grant private routes when connecting, an amber note says so and offers to reconnect.

### Shortcuts help

A round "?" button at the right of the timeline toolbar (and the "?" key) opens a light-dismiss popover anchored bottom-right. It holds a list of `kbd` keys and what they do. There is no tour: hints live where the action is.

### Points of interest (OpenStreetMap)

Drinking water, springs and taps (within 150 m of the route), summits (250 m) and passes (150 m) come from OpenStreetMap through Overpass, with a mirror as fallback, and are cached for the session. They are drawn as outlines so they never read as part of the plan: a hollow drop on a small white disc for water, a filled stone triangle for a summit, and a dip stroke for a pass. On the profile, water sits on the baseline and summits and passes sit just above the line. Hovering shows the name, altitude and km. A water source opens a card ("km 14.2 · a 70 m de la ruta", a reminder to check it runs) with one Route Blue action, "Añadir como avituallamiento de agua", and once added it gives way to the planned drink. Water sources also appear as their own rows in the on-screen plan sheet ("Manantial de la Fuenfría (a 80 m)"), quieter than planned rows (11px grey label, regular-weight time, tighter padding, the distance never wrapping on its own). They are not part of the plan: the printed sheet, the pace band, the copied text and the Garmin file leave them out until one is added as a drink.

### Point card (map hover)

A plain white card with an 8px radius, 1px hairline border and Map card shadow. It shows km and altitude in the header, a two-column grid of Tiempo (elapsed), Hora (clock time, with a race start) and Ritmo aquí (the terrain-adjusted pace at that point) in tabular mono, and a weather row with a wind arrow and a relative-wind label in its data colour.

## Do's and Don'ts

### Do:

- **Do** keep Route Blue for the thing being acted on: armed tool, hover, focus, the finish time.
- **Do** set every time, pace, distance and altitude in tabular monospace.
- **Do** colour plan data by the Data Colour Rule, and use the same colour on the map, profile and inspector.
- **Do** put new UI in the top bar, the timeline toolbar or a floating corner over the map, never in a sidebar.
- **Do** make new and reworked controls friendly and clear: readable labels, enough padding, help in plain Spanish.
- **Do** keep the app light only. Don't add `dark:` variants: the dark variant is bound to a `.dark` class the app never sets.
- **Do** give every data colour a legend or text label, as with the wind legend, the grade legend and the zone pace labels.

### Don't:

- **Don't** give the UI a fitness-app marketing look: no energetic gradients, neon or sporty hero styling.
- **Don't** decorate: no illustrations, heavy shadows or cards-for-everything.
- **Don't** use Strava Orange outside Strava-branded elements.
- **Don't** add shadows to bars or bands attached to the page. Only overlays on the map float.
- **Don't** introduce a second accent colour or reuse a data colour for a different meaning. The altimeter ramp is for grade only.
- **Don't** use saturated fills for big areas: zones are a strip and an outline, never a tint over the terrain, and the altimeter ramp fills only the profile area and the route line.
