---
name: No Petes
description: The race plan as a table of aid-station placards, laid over a rich topographic map of the course.
colors:
  board: '#fbfaf7'
  placard-white: '#ffffff'
  ink: '#141414'
  tape-red: '#d22630'
  hivis: '#e4f53a'
  hivis-press: '#d6e82c'
  clock: '#ff3b2f'
  ramp-50: '#f6f5f1'
  ramp-100: '#eeede8'
  ramp-200: '#e2e1db'
  ramp-300: '#cdccc5'
  ramp-400: '#a3a29a'
  ramp-500: '#6f6e68'
  ramp-600: '#5a5a55'
  ramp-700: '#454541'
  ramp-800: '#323230'
  ramp-900: '#232321'
  pace-faster: '#22c55e'
  pace-faster-ink: '#15803d'
  pace-slower: '#f97316'
  pace-slower-ink: '#a85400'
  pace-even: '#6f6e68'
  pace-even-ink: '#454541'
  wind-head: '#ea580c'
  wind-tail: '#16a34a'
  wind-cross: '#64748b'
  feed-food: '#f59e0b'
  feed-food-ink: '#b45309'
  feed-drink: '#0ea5e9'
  feed-drink-ink: '#0369a1'
  climb-ink: '#b42318'
  descent-ink: '#2f6db3'
  strava-orange: '#fc4c02'
  grade-steep-descent: '#4f86c6'
  grade-descent: '#a8c8ea'
  grade-flat: '#e6e4df'
  grade-gentle: '#f4d03f'
  grade-moderate: '#f39c34'
  grade-hard: '#e0442c'
  grade-very-hard: '#9e1c1c'
  grade-steep: '#1c1917'
  grade-descent-line: '#6fa3dc'
  grade-gentle-line: '#e9bd16'
  grade-moderate-line: '#ef8a17'
typography:
  display:
    fontFamily: "'Archivo Narrow', 'Archivo', ui-sans-serif, sans-serif"
    fontSize: '1.25rem'
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: '0.04em'
  figure-hero:
    fontFamily: "'Archivo Narrow', 'Archivo', ui-sans-serif, sans-serif"
    fontSize: '1.5rem'
    fontWeight: 700
    lineHeight: 1
    fontFeature: 'tnum'
  figure:
    fontFamily: "'Archivo Narrow', 'Archivo', ui-sans-serif, sans-serif"
    fontSize: '1.125rem'
    fontWeight: 600
    lineHeight: 1.25
    fontFeature: 'tnum'
  figure-field:
    fontFamily: "'Archivo Narrow', 'Archivo', ui-sans-serif, sans-serif"
    fontSize: '1rem'
    fontWeight: 600
    lineHeight: 1.25
    fontFeature: 'tnum'
  figure-table:
    fontFamily: "'Archivo Narrow', 'Archivo', ui-sans-serif, sans-serif"
    fontSize: '13px'
    fontWeight: 600
    fontFeature: 'tnum'
  title:
    fontFamily: "'Archivo Narrow', 'Archivo', ui-sans-serif, sans-serif"
    fontSize: '0.875rem'
    fontWeight: 600
    letterSpacing: '0.08em'
  label:
    fontFamily: "'Archivo Narrow', 'Archivo', ui-sans-serif, sans-serif"
    fontSize: '11px'
    fontWeight: 600
    letterSpacing: '0.08em'
  body:
    fontFamily: "'Archivo', ui-sans-serif, system-ui, sans-serif"
    fontSize: '0.75rem'
    fontWeight: 400
    lineHeight: 1.33
  axis:
    fontFamily: "'Archivo', ui-sans-serif, system-ui, sans-serif"
    fontSize: '10px'
    fontWeight: 400
rounded:
  none: '0px'
  sm: '1px'
  md: '2px'
  full: '9999px'
spacing:
  xs: '4px'
  sm: '8px'
  md: '12px'
  lg: '16px'
  xl: '20px'
  2xl: '24px'
components:
  button-tool:
    backgroundColor: '{colors.board}'
    textColor: '{colors.ink}'
    typography: '{typography.label}'
    rounded: '{rounded.none}'
    padding: '4px 10px'
  button-tool-active:
    backgroundColor: '{colors.ink}'
    textColor: '{colors.board}'
    typography: '{typography.label}'
    rounded: '{rounded.none}'
    padding: '4px 10px'
  button-primary:
    backgroundColor: '{colors.hivis}'
    textColor: '{colors.ink}'
    typography: '{typography.label}'
    rounded: '{rounded.none}'
    padding: '4px 10px'
  button-primary-hover:
    backgroundColor: '{colors.hivis-press}'
  segment:
    textColor: '{colors.ramp-600}'
    typography: '{typography.label}'
    padding: '6px 10px'
  segment-active:
    textColor: '{colors.ink}'
  field-figure:
    textColor: '{colors.ink}'
    typography: '{typography.figure}'
    rounded: '{rounded.none}'
    padding: '0 0 2px 0'
  finish-cell:
    backgroundColor: '{colors.ink}'
    textColor: '{colors.clock}'
    typography: '{typography.figure-hero}'
    padding: '4px 20px'
  top-bar:
    backgroundColor: '{colors.board}'
    textColor: '{colors.ink}'
    height: '64px'
  map-layers-card:
    backgroundColor: '{colors.board}'
    textColor: '{colors.ink}'
    rounded: '{rounded.none}'
    width: '224px'
  inspector-panel:
    backgroundColor: '{colors.board}'
    textColor: '{colors.ink}'
    rounded: '{rounded.none}'
    padding: '12px 16px'
    width: '320px'
  plan-row-selected:
    backgroundColor: '{colors.placard-white}'
    textColor: '{colors.ink}'
    typography: '{typography.figure-table}'
---

# Design System: No Petes

## Overview

**Creative North Star: "Mesa de avituallamiento"**

Every stop of the plan is an aid-station placard: km, passage time and what is there, legible at arm's length. The interface is the laminated board an organiser props on the table: an off-white ground, black ink, square corners, 1px ink rules, figures and labels in a condensed race-signage grotesk set in capitals. Two pieces of race kit carry all the emphasis. Barrier tape (red and white diagonal stripes) wraps whatever is selected or active, and a hi-vis vest yellow sits behind the one primary action. The finish time reads off a race clock: red seven-segment LED figures on an ink cell, the one big number on screen. Nothing else on the chrome is coloured.

The course itself is rich and saturated. A full-width topographic map, configurable from a square "Capas" card (relief, water, summits, wind, temperature and humidity), takes the top of the screen; the route is drawn on it in the altimeter grade colours. The bottom band switches between the editable elevation profile (Perfil) and the plan sheet (Plan), a column of placards with guide words for the stretch in view and an "El plan" column of take-away actions ending in the hi-vis "Exportar a Garmin". All the colour that is not tape or hi-vis belongs to data: grade, pace against target, wind, feeds and points of interest.

The chrome is one neutral ramp of eleven warm greys (Tailwind's gray scale is replaced by it), so no stray grey can appear. Editable values are not boxes but figures written on a dotted rule, like a filled-in form. Removed things don't vanish: the undo notice shows them struck through. The app is light only. Confirmed rejections: grey panels, rounded input boxes and a single blue accent (the category default this world replaced), fitness-app marketing styling, and decoration.

**Key Characteristics:**

- Laminated-board ground (#fbfaf7), ink (#141414) and one 11-step warm neutral ramp; no other greys on chrome.
- Archivo Narrow in capitals for every figure, label, title and button; Archivo for running text.
- Barrier tape marks selection and active state; hi-vis marks the one primary action; the finish time reads off a finish clock.
- Square corners, 1px ink frames and rules, no shadows on chrome.
- Editable figures on dotted rules, not in boxes.
- A saturated topographic map and an altimeter-coloured profile carry the colour; the chrome stays black and white.
- Spanish-language UI, short labels, help in `title` tooltips.

## Colors

Black ink on an off-white board, two pieces of race kit (tape red, hi-vis yellow) for emphasis, and a fixed data vocabulary for the course and the plan.

### Primary

- **Barrier Tape Red** (`tape-red`): the selection and active-state mark, always drawn as tape: a red-and-white diagonal stripe (6px red, 6px white, at −45°). It underlines the active segment of every segmented switch (4px), wraps the selected plan row top and bottom (3px), brackets a selected zone's rows (tape above the first, below the last), and rings a selected feed pin on the map. As flat text or a 1px border (never striped) the same red is the danger ink: destructive text actions ("Eliminar", "Quitar ruta", "Desconectar"), field errors, import and weather errors, and the strike-through in the undo notice. Hovering an ink text action turns it tape red.
- **Hi-vis Yellow** (`hivis`, pressed `hivis-press`): the vest colour, behind exactly one thing: the one primary button on screen ("Exportar a Garmin", or "Importar ruta" before any route). Ink text always sits on it. It is also the text-selection colour.
- **Clock Red** (`clock`): the LED digits of the finish clock, the Tiempo total cell, on an Ink panel with its label in board at 70%. Nowhere else; the race clock is the only lit thing in the top bar.

### Secondary (data semantics, not decoration)

- **Altimeter ramp** (`grade-steep-descent` → `grade-steep`): the grade colours every race profile uses, measured over a 250 m window. Descents are blue (below −8 % and −8 to −3 %), the flat is light grey, and climbs go yellow (3–6 %), orange (6–9 %), red (9–12 %), dark red (12–15 %) and black (above 15 %). It fills the area under the elevation profile (softened to 40% at rest, full strength under the cursor and in print) and draws the route on the map, so each climb can be found on the course. On the map the pale bands use darker line variants (`descent-ink` for steep descent, `grade-descent-line`, `wind-cross` slate for the flat, `grade-gentle-line`, `grade-moderate-line`); the steeper bands keep their own colour.
- **Faster Green** (`pace-faster`, ink `pace-faster-ink`), **Slower Orange** (`pace-slower`, ink `pace-slower-ink`), **Even Slate** (`pace-even`, ink `pace-even-ink`): a pace zone faster than, slower than or at target pace (or with no target).
- **Headwind Orange** (`wind-head`) / **Tailwind Green** (`wind-tail`) / **Crosswind Slate** (`wind-cross`): wind arrows on the map (as filled discs), the profile's wind lane, the wind legend, and the "de cara / a favor / lateral" labels, which are set in ink (the colour lives on the discs and arrows), so wind orange never reads as the red of a climb or of "Eliminar".
- **Banana Amber** (`feed-food`, ink `feed-food-ink`) and **Water Sky** (`feed-drink`, ink `feed-drink-ink`): food and drink feeds. Pins are filled with the colour and carry a white authored icon; on the board the icon and text use the ink variant. `feed-drink-ink` is also the ink of OpenStreetMap water sources.
- **Climb Ink** (`climb-ink`) and **Descent Ink** (`descent-ink`): the text-safe versions of the altimeter ramp, for ascent and descent figures in the plan sheet.

### Tertiary

- **Strava Orange** (`strava-orange`): a third-party brand colour, used only for the Strava logo (on the ink-framed "Conectar con Strava" button and as a badge on the athlete's avatar). Never an accent.

### Neutral

- **Board** (`board`): the page, top bar, band, panels, cards and buttons. Tailwind's `white` is remapped to it, so every "white" surface is the laminated off-white.
- **Placard White** (`placard-white`): true white, kept for the white stripes of the tape, the selected plan row inside its tape, the casing of the route line, and the discs under map markers.
- **Ink** (`ink`): all text, figures, frames, rules, the active toggle fill, the hover crosshair and its dot on the profile and map, focus outlines, checkboxes (`accent-color`) and the caret. It is also the last step of the ramp.
- **The ramp** (`ramp-50` … `ramp-900`): `ramp-200` for hairline dividers inside a frame, `ramp-300` for the resting border of a tool button, `ramp-400` for placeholders and the scrollbar thumb, `ramp-500` for quiet text (empty states, hints), `ramp-600` for labels (`dt`, table headers, inactive segments), `ramp-700` for secondary body text. `ramp-50`/`ramp-100` are hover fills.

### Named Rules

**The Tape Means Selected Rule.** The striped tape appears only on what is selected or active: a segment, a plan row, a zone's rows, a feed pin. It is never a decoration, a divider or a heading underline. The same red unstriped is the danger ink, and nothing else.

**The One Vest Rule.** Hi-vis sits behind one primary action per screen. A second hi-vis element dilutes the one thing the runner must see.

**The One Ramp Rule.** Chrome greys come from the 11-step ramp and nowhere else. Slates outside it are data (wind, even pace, the flat on the map), never chrome.

**The Data Colour Rule.** Green, orange, amber, sky and the altimeter ramp belong to plan data and keep the same meaning on the map, profile, plan sheet, inspector and hover card. Faster or tailwind is always green, slower or headwind always orange. Grade is the altimeter ramp, read as bands, never as a single accent.

**The Profile Owns Pace Rule.** Pace zones are drawn only on the elevation profile and the plan sheet, never on the map. On the map, green and orange always mean wind.

## Typography

**Display / Figure / Label Font:** Archivo Narrow (500, 600, 700, from Google Fonts), with Archivo and the system sans as fallback. The `font-mono` and `font-display` families both resolve to it.
**Body Font:** Archivo (400, 500, 600), with the system sans as fallback.

**Character:** a condensed race-signage grotesk in capitals for everything a runner reads off a placard, paired with its wider sibling for sentences. The page sets `tabular-nums` globally, so every figure lines up in columns.

### Hierarchy

- **Display** (Narrow 600, caps, 20px; 16px on a phone; 0.04em): the route name at the top left. It is also the control to change the route.
- **Figure Hero** (Narrow 700, 24px, line-height 1): the finish time while it is being typed; at rest it is drawn as seven-segment LED digits on the finish clock. The single largest figure on screen.
- **Figure** (Narrow 600, 18px): top-bar figures (Distancia, Desnivel, Ritmo objetivo, Salida) and the numbers of the first steps.
- **Figure Field** (Narrow 600, 16px): inspector values (Duración, Entras → sales, pace fields).
- **Figure Table** (Narrow 600, 13px): km and Hora in the plan sheet; the other columns are 12px Narrow.
- **Title** (Narrow 600, caps, 14px, 0.08em): panel and popover titles ("Importar ruta", "Zona 7:00 · km 6.08–10.80", "Atajos de teclado").
- **Label** (Narrow 600, caps, 11px, 0.08em): every `dt`, table header, button, segment, layer name, group legend, guide words, and the "El plan" column head. Units follow figures in 12px caps.
- **Body** (Archivo 400, 12px; notes 14px): hints, explanations, the status line, card copy.
- **Axis** (10px): profile axis ticks and clock-time marks.

### Named Rules

**The Placard Rule.** Anything a runner would read off a placard (a time, a pace, km, metres, °C, km/h, a label, a button) is set in Archivo Narrow; whole sentences are set in Archivo. Labels and buttons are capitals with 0.08em tracking.

**The One Big Number Rule.** Only the finish time is set at 24px bold, as the LED finish clock (Clock Red on ink; never on hi-vis). Every other figure stays at 18px or below.

**The Unit Rule.** A pace always carries its unit ("8:30/km", or "/km" in caps beside a figure field), so it never reads as a time of day next to passage times; a bare h:mm or m:ss is always a clock. Numbers are Spanish: a decimal comma, km to one decimal where read ("21,8 km", "km 6,0") and two only in a field you edit ("6,00"). Empty fields show their format as the hint ("m:ss", "hh:mm", "h:mm:ss", "dd/mm/aaaa") in regular-weight `ramp-500`, never an example value that could pass for a set one.

## Layout

A full-viewport, three-band column (`100dvh`, no page scroll):

1. **Top bar** (min 64px, ink rule below): the route name in display caps with a plain "Cambiar ruta" text button (ink underline, tape when the panel is open), then the plan figures as a `dl` of cells separated by `ramp-200` rules: Distancia and Desnivel + (from `lg`), Ritmo objetivo, Salida (date and time), and Tiempo total on its finish clock, with the Strava account at the right after a rule. Cells are 16–20px wide-padded. On a phone the figures take their own row under the title and the finish time comes first. Before any route the name stands alone, so it carries a one-line description in Archivo 13px `ramp-700`: beside it after a `ramp-200` rule on a wide screen, on its own row under it on a phone.
2. **Map** (flexible): Leaflet, full-bleed, one keyboard stop named "Mapa de la ruta" (zoom buttons "Acercar"/"Alejar"; the tile credits are skipped by Tab), tiles at full colour (`saturate(1.08) contrast(1.03)`). Asfalto is OpenFreeMap Liberty, a vector style drawn through MapLibre (loaded only while Asfalto is shown; free, no key); Trail is Stadia Maps Outdoors (trails and summits), which hands over to OpenTopoMap if its tiles keep failing. Either can carry Esri hillshade multiplied over it ("Relieve"). Zoom sits top-left in a square ink frame, the Capas card top-right, the inspector top-left beside the zoom, the wind legend bottom-left above the credits, and the undo notice centred near the bottom. Under the zoom, "Ver ruta entera" frames the course again; until the runner moves the map by hand it keeps framing the whole route as its height changes. Changing route over an open plan asks first: "Conservar el plan" or "Empezar de cero" (first when coming from the example).
3. **Band** (ink rule above): `clamp(220px, 34vh, 340px)` on Perfil; on Plan, on a desk screen, the band fits the whole race (at least 300px, at most the screen less 280px, capped at 960px), so a race reads at a glance and the map gives way to a locator strip; past that the sheet scrolls. Taller on a phone (`clamp(260px, 46dvh, 420px)` and `clamp(300px, calc(100dvh - 330px), 760px)`), since the plan is the product and the map gives way to it. The point card on the map stays away while the inspector shows the same feed. A 48px toolbar (Perfil | Plan, then tools or split interval), a fixed 24px status line, then the profile or the sheet. From 1024px the Plan view puts the sheet on the left (capped at 72rem) and the "El plan" column (256px) on the right; below that the actions sit in the toolbar.

**On a phone the plan is read, not built.** Each row carries its weather as a quiet second line under the hito ("6° · 41 km/h lateral"), since the Meteo column is gone; the strip (about 140px) starts at the start, up close, never as a thumbnail of the whole route; the layers sheet always starts folded and closes with Escape or a tap outside. The Plan tab gives the sheet everything but a strip of map (about 140px): touching a row reads that point, and the strip follows it up close (zoom 14) with the point's dot but no card, since the row already reads it out. The plan's take-away actions fold into one "Más" sheet beside the hi-vis "Exportar a Garmin". The layers card collapses to a single "CAPAS" button; its list (with Asfalto/Trail and the wind key, which the map has no room for) opens as a bottom sheet. Leaflet's zoom buttons hide (phones pinch), and the tile credits keep to one line.

Spacing follows a 4px grid: 4–8px inside controls, 12–16px inside panels and between groups, 16–24px of horizontal padding at the band and bar edges. Desktop is the main use. On coarse pointers buttons and segments grow to a 44px touch height, and the inspector and import panel become sheets docked to the bottom of the screen.

**The Course-First Rule.** The map and the band get all the space not needed for a control. UI goes in the top bar, the band toolbar, or a square card in a map corner, never in a sidebar that shrinks the course.

## Elevation & Depth

Flat. The chrome has no shadows at all: bars, the band, panels, cards, popovers, the hover card and Leaflet's own zoom, tooltip and popup are separated from the map by a 1px ink frame on the board, square, with `box-shadow: none`. Depth inside a panel is a 1px ink rule under its header and `ramp-200` rules between rows.

### Shadow Vocabulary

Shadows exist only on marks placed on the map, to lift them off busy tiles:

- **Pin** (`box-shadow: 0 1px 3px rgba(0,0,0,.35)`): feed pins. Selected: `0 0 0 3px #fff, 0 0 0 5px #d22630`, a white gap and a tape-red ring.
- **Disc** (`box-shadow: 0 1px 2px rgba(0,0,0,.35)`): the coloured wind discs and the white discs under water sources.
- **Halo** (`filter: drop-shadow(0 0 1.5px #fff) drop-shadow(0 0 1px #fff)`): summit and pass marks.

**The Ink Frame Rule.** Anything that floats over the map is framed in 1px ink, not lifted by a shadow. Shadows belong to map marks only.

## Shapes

Square. Fields, buttons, panels, cards, segments, the finish clock, `kbd` keys and the athlete avatar have no radius; the theme radii are capped at 1–2px so nothing inherited can round. Borders are 1px (1.5px for the dotted field rule and the dashed file box). Circles are kept for what is a point on the course: feed pins, the hover dot, marker discs, and the wind legend's dots. Pace zones are square-cornered bands the full height of the profile, with draggable edges. The tape is always a −45° diagonal stripe.

## Components

### Buttons

Condensed capitals on a square frame, like the labels on an organiser's crate.

- **Shape:** square, 1px border, Label type (11px Narrow caps), padding 4px 10px, optional leading icon; 44px tall on coarse pointers.
- **Tool (default):** board fill, `ramp-300` border, ink text. Hover turns the border ink.
- **Toggle active** (`aria-pressed`): ink fill and border, board text. Marks the armed tool (Zona de ritmo, Comida, Agua).
- **Primary:** hi-vis fill, ink border and text; hover `hivis-press`. One per screen: "Exportar a Garmin" (disabled with a tooltip until there is a target pace) or "Importar ruta" before any route, which lives only in the first steps under the map (the top bar carries none), so the vest is never worn twice.
- **Disabled:** 40% opacity, not-allowed cursor.
- **Text action:** Label caps without a frame. Ink with a 1.5px underline for "Cambiar ruta"; tape red with an underline on hover for destructive actions.
- **Typing:** fields read figures as a runner types them: a pace as "5:30", "5,30", "5.30" or "5'30", "5" as 5:00 and "6,3" as 6:30; a finish time as "1:45:00", "3h30", "1,45" or a bare number of minutes ("95"), hours when only that makes sense ("3" for a marathon).
- **Focus:** a 2px ink outline, offset 1–2px, set globally on `:focus-visible` (plan rows draw it inside the row). Pointer focus draws nothing; the browser's blue ring never shows.

### Segmented switch

Perfil | Plan, Asfalto | Trail, Parciales 1 · 2 · 5 km, and the import panel's source switch all use it: plain caps segments with no frame, inactive in `ramp-600` (ink on hover), the active one in ink with a 2px ink underline. Only the band's Perfil | Plan tabs wear the 4px tape underline, so tape never marks more than the active band and the selected item at once. Arrow keys switch the band tabs; the last tab is remembered per browser.

### Inputs / Fields

- **Style:** no box. A figure written on a 1.5px dotted ink rule (at 70%; Clock Red at 70% on the finish clock). In the top bar each field, the race date included, fits what it holds (or its placeholder when empty), so the rule runs exactly as far as the figure, transparent fill, square, no side padding. Variants: Figure Hero on the finish clock, Figure in the top bar, Figure Field in the inspector, 14px Archivo for notes. Placeholders show the format ("5:30", "08:30") in `ramp-400`.
- **Focus:** the rule turns solid ink. No ring.
- **Commit model:** values commit on blur or Enter, not on every keystroke.
- **Error:** the rule turns solid tape red, and a small board tag with a 1px tape border and tape text sits under the field saying how to write the value ("Usa min:seg por km, como 5:30"). A second `ramp-600` line says which value is still in use ("Mientras tanto se usa 6:00"), so totals never change silently. The typed value stays; Escape restores the previous one.
- **Checkboxes:** 14px, square, ink accent, with a Label caps name.

### Finish cell (signature)

The Tiempo total cell in the top bar is a finish clock: an Ink panel, its Label in board at 70%, the finish time as a seven-segment LED readout (`SegmentDisplay`: lit segments in Clock Red, unlit ones at 13% behind them, slanted 6°, the height of Figure Hero) on a dotted rule of the same red. Clicking or tabbing in swaps the readout for the plain field to type in, inside the readout's own box (nothing moves), with the selection in Clock Red; leaving it brings the readout back. Enter on a value it can't read keeps the focus in the field (Escape restores the time in use), and its message opens a line of its own under the top bar's figures (as for every top-bar field), never over a value or the map's controls. Leaving a field untouched never commits it, so a pace shown rounded (5:28) never moves the finish time. It is editable: typing a finish time ("1:45", "3h30", "45:30") sets the target pace that gives it, with zones keeping their own pace, and typing a pace updates the total. A small status line beside it says where the weather comes from. On a phone, where the plan is read rather than built, the figure strip folds to the Tiempo total cell and a one-line summary ("6:00/km · 06/12 09:00") whose "Editar" opens Ritmo objetivo and Salida below it.

The site's icon is the same finish clock: "42" in Clock Red on an Ink tile. At tab sizes (`favicon.svg`, `favicon.ico` 16/32/48) the digits are continuous square strokes, slanted 6°, filling the tile so they stay legible at 16px; at home-screen sizes (`apple-touch-icon.png` 180, `icon-192.png` and `icon-512.png` in the manifest) they are the full seven-segment readout with unlit segments at 16%, over a strip of barrier tape. Theme colour Ink.

### Capas card

Square ink-framed board card in the map's top-right corner (224px). Its head row holds the Asfalto | Trail switch and a "Capas" fold toggle with a chevron; below a `ramp-200` rule the layers are grouped under Label legends: Terreno (Relieve), Puntos (Fuentes, Cumbres y collados, Refugios), Tiempo a tu paso (Viento, Temperatura y humedad). Unchecked layers dim to `ramp-500`. Folded by default so the map reads as a map; once opened on a desk screen it stays open (remembered per browser); on a phone it always starts folded. It hides before any route, when the import panel owns the corner.

### Inspector panel

A square ink-framed board card (320px) beside the zoom when a zone or feed is selected: a header with a Title ("Zona 7:00 · km 6.08–10.80", "Agua · km 8.4") over an ink rule, a body of labelled figures and fields (16px side padding, 16px between groups), and a footer with the tape-red destructive action. In a zone, Duración and "Entras → sales" (clock times when there is a race start) come right after the pace, before the terrain explanation and the note. The body scrolls if the card would leave the map. On a phone it is a sheet docked to the bottom (up to 70% of the height, ink rule on top) so close and delete stay within reach of the thumb.

### Elevation timeline (signature)

The plan's main editing surface. The elevation is a 1.5px line over an area filled with the altimeter ramp by grade, in calm blocks (at least 200 m and 12px wide; shorter wiggles fold into the neighbour with the closest grade), softened to 40% at rest so the plan on top leads. Pace zones are drawn over the terrain without tinting it: a solid strip along the top, a 1.5px full-height outline (2.5px when selected) and a near-clear fill (5%, 12% when selected) in the zone's pace colour, with the pace as a 10px label with a white halo in the zone's ink. Zone edges show a small white grip on hover and on the selected zone. Feed pins sit on top; water sources sit on the baseline and summits and passes just above the line. The optional wind lane runs along the bottom. Hovering draws an ink crosshair with an ink dot ringed in white, mirrored on the map, and fills the fixed 24px status line (km, alt, `pend`, tiempo, hora, ritmo aquí, weather); when idle the line says the next step, and an armed tool's hint shows there in semibold ink. Tools are armed from the toolbar and used on the profile: drag for a zone, click for a feed. The profile is keyboard-operable: arrows move the crosshair (Shift for 1 km), Enter places the armed tool or opens what is under it. On touch, a tap or drag moves the crosshair and the readout stays after the finger lifts (a tap on the map clears it); zones and feeds open on click, never on press, so the tap never lands in the sheet that opens under the finger; hints speak of tapping and shortcuts are hidden. The grade legend sits in the toolbar from 1024px, labelled per band; below that it is a compact strip from "bajada" to "subida", each swatch named on hover and for screen readers.

### Plan sheet (signature)

The plan written out as a column of placards: one row per feed, zone boundary and split, plus Salida and Meta. Splits default to every km up to a half marathon and every 5 km beyond; the Parciales switch overrides that, remembered per route. Above the table, guide words name the stretch in view ("km 12.0 – 18.5 a la vista"), like the head of a dictionary page. Columns: km and Hora (Figure Table, ink), Hito (what the row is: a feed icon in its ink, a square in the zone's pace colour, a dashed square for the end of a zone; names in 12px caps, notes in Archivo), Acumulado, Ritmo del tramo, Desnivel tramo (climb in `climb-ink`, descent in `descent-ink`) and Meteo (`18° · 72 % · 9 km/h de cara`). On a phone Acumulado, Ritmo del tramo and Meteo drop out. The header is sticky over the scrolling body with an ink rule under it; rows are separated by `ramp-200` rules. The selected row is wrapped top and bottom in tape on placard white; a selected zone is bracketed from its first row to its last. Hovering a row moves the crosshair on the map; rows with a zone or feed are focusable and open the inspector. Water sources from OpenStreetMap are folded behind a "Fuentes cercanas (n)" checkbox in the guide-words line; when shown they are quieter rows (11px `ramp-500` label, regular-weight time) and are never part of the plan: the printed sheet, the pace band, the copied text and the Garmin file leave them out until one is added as a drink. Like a splits table, each row carries the leg that ends at it (Ritmo del tramo, Desnivel tramo: the stretch run to get there from the previous plan row), in the row's own line, in 12px `ramp-700` figures; legs run between plan rows only, so fountain rows carry no leg and never change one or absorb a split. The sheet is one Tab stop; ↑/↓ walk every row, passage times included. The carbohydrate strategy sits in the sheet's toolbar after the Parciales switch: "Hidratos", a fitted figure field for grams per hour, "g/h · cada" and a 30 | 60 min segmented switch, then a "Sal cada hora" checkbox and a quiet count ("6 tomas de 30 g · 3 de sal"). With salt on, a tablet goes every hour: on the carbohydrate take that falls then ("Toma 2 · 30 g de hidratos + sal", Garmin "Toma 30g+S") or, without a carbohydrate strategy, as a take of its own ("Pastilla de sal", a small white pill with a `ramp-700` edge; on the profile the same pill beside or instead of the sachet). The takes are computed from the plan's clock, never stored: one every interval from the start, none in the last 10 minutes, placed on the route by the passage time, so they move when the pace does. Each take ("Toma 2 · 30 g de hidratos", a gel sachet glyph with a crimped `feed-food-ink` seal over a `feed-food` body, never a plain square, so it can't read as a zone's mark) is written on the plan row nearest to it in time (a split, a feed, a zone boundary) when one is within ±90 s, close enough that the sheet, the map and the watch agree on where it is (every split reads "PARCIAL" in its hito, so a printed sheet tells rows apart, and keeps it when a take is written on it: "Parcial · Toma 1 · …"; on a phone the take shortens to "30 g"); otherwise it gets a row of its own at its place on the route, which, like a fountain, carries no leg and never absorbs a split. Either way it is in the printed sheet, the pace band ("30 g"), the copied text and the Garmin file (a Food course point "Toma 30g"). On the profile each take is the same sachet in its own row just under the zones' top strip (never on it), with the salt pill under it, on a board halo and with no line down to the ground (takes fall on the clock's half hours, where the time ticks already draw one); a take that would sit on a zone's pace label drops below it. On the map a take is a moment on the clock, not a station, so it is never boxed on the line: a short notch across the route (2.5px `feed-food-ink` with a board edge, turned to the route's bearing), like a timing mat at a checkpoint, with the sachet (and the salt pill under it) standing 15px off the route on the runner's left (the wind discs take the right), unboxed on a soft board halo, named on hover; only the glyph takes the pointer, so the line beside it still reads the point; "Geles y sal" in the Capas card's Puntos group switches them. On a phone, Parciales and the strategy fold into one "Estrategia" chip ("5 km · 60 g/h · sal") that opens a bottom sheet. A row selected elsewhere (on the map, the profile, or just added) scrolls to the middle of the sheet and flashes hi-vis once.

### El plan column

From 1024px the take-away actions stand in their own 256px column right of the sheet, under an "El plan" Label: Copiar texto, Imprimir hoja, Imprimir pulsera, each a full-width caps row with a short hint at the right and a `ramp-200` rule below (hover turns it tape red), then the hi-vis "Exportar a Garmin" at the foot of the column, larger (14px, 12px 16px padding). Below 1024px the same actions are tool buttons in the toolbar.

### Print documents

Printing replaces the app with a print-only document, colours kept exact. The A4 sheet (12mm margins) has the title, a facts line in Narrow figures, a small static profile with terrain, zones and feeds, and the full table. The pace band is a 58mm strip with a 1px ink border holding only km, passage time (semibold figures) and elapsed time, with feeds and zone starts noted in small sans.

### Undo notice

Nothing disappears; it is cancelled. A square ink-framed board strip near the bottom of the map shows what was removed struck through in tape red (2px decoration) in Label caps, followed by a short past-tense message, a "Deshacer" caps action (tape on hover) behind a `ramp-200` rule, and a close icon. It dismisses itself after 6 s and is announced politely to screen readers. Every change to the route or plan can be undone (Cmd/Ctrl+Z as well), so destructive actions ("Eliminar", "Quitar ruta", the Delete key) never ask for confirmation. Undoing says what came back ("Zona 11:30/km: recuperada") and offers "Deshacer otro".

### Points of interest (OpenStreetMap)

While OpenStreetMap is being queried the layers card notes "buscando…" beside Puntos, and "sin conexión · reintentar" if it fails. Drinking water, springs and taps (within 150 m of the route), summits (250 m), passes (150 m) come from OpenStreetMap through Overpass, with a mirror as fallback, cached for the session, and each kind is switched from the Capas card. They are outlined marks on the app's 16px icon grid, so they read as "on the map", not "in the plan": a hollow drop in `feed-drink-ink` on a small white disc for water, a filled ink triangle for a summit, an ink dip stroke for a pass. The size hierarchy is fixed and the same on map and profile: planned feeds (24px pins, 30px selected) > summits and passes (14px) > water (11px). Hovering shows the name, altitude and km. A water source opens in the inspector itself (a floating card on desktop, a bottom sheet on a phone), from its map mark or its plan row, with the same anatomy on the board colour: its name in caps, "km 1.0 · pasas a las 09:08" in figures, the distance from the route, a reminder to check it runs, and one ink-framed "Añadir como avituallamiento de agua" button. On the map and the profile only named summits and passes you cross (60 m) are drawn, thinned so no two marks overlap; the rest appear from zoom 15.

### Map marks

- **Route:** a 10px ink casing at 70%, a 7px white casing, then a 4px line in the grade line colours with butt caps, so every grade reads on any tiles.
- **Feed pins:** circles filled with the feed colour, a 2px white border and a white icon; selected pins grow and take the tape-red ring.
- **Wind arrows:** one per km (at least 72px apart on screen), on an 18px disc standing 16px beside the route on its right-hand side, so the line keeps its grade colours unbroken. Sized by strength (10–15px). Every disc is filled with its wind colour (orange de cara, green a favor, slate lateral) under a white arrow and a thin white ring, so how the wind hits reads at a glance from the colour and where it blows from the arrow; as a disc beside the line it never reads as part of the route's grade colours. The legend draws the same discs, and the profile's wind lane uses the same language: each segment filled with its wind colour under a white arrow, with its speed in white figures beside it where the segment has room (the unit, "km/h", sits once under the lane's "viento" label), so a breeze and a gale look different. Hovering a wind disc on the map (tapping it, on touch) paints the stretch its figures stand for (half way to the samples before and after it, about a km, the same split the wind lane uses) as a 22px band in its wind colour at 70% under the route, so you see exactly where that wind applies. Wind under 10 km/h is calm: its disc, segment and arrow turn `ramp-400` grey and its word reads "calma", so colour is kept for wind that costs time. With "Temperatura y humedad" on, a square ink-framed tag in 11px Narrow figures ("3° · 81 %") sits beside the marks at planned feeds and every 5 km, not at every arrow; the Meteo column has the rest.
- **Hover point:** an ink dot with a 3px white ring, with the point card beside it.

### Point card (map hover)

A square board card with a 1px ink frame and no shadow. A header with "km 14.2" in Title caps and the altitude, a two-column grid of Tiempo, Hora (with a race start) and Ritmo aquí in Narrow figures, and a weather row (temp, hum, a wind arrow and the relative-wind label in its data colour). It sits above the point and flips below or to the side near the map's edges.

### Import panel

A square ink-framed panel titled "Importar ruta" (or "Cambiar ruta"). It opens on the GPX file unless Strava is connected, then on the Strava routes; the sources switch in the segmented switch. The file source is a large box with a 1.5px dashed ink border that is itself the picker ("Elige un archivo .gpx · o suéltalo en cualquier parte de la página"). A `.gpx` can be dropped anywhere on the page: a dashed ink frame on the board says what will happen. With more than eight Strava routes a search box filters them by name, ignoring case and accents. With a route loaded the footer holds "Quitar ruta" in tape red. The panel is never taller than the map, and on a phone it docks to the bottom as a sheet.

### First steps (no route)

Before any route the band grows (it takes room from the empty map) and holds the welcome in two columns. On the left, the three steps as the stops of a course: each number on a small ink km-marker (Narrow bold, board on ink, square), joined by a 1.5px dotted ink rule; a Title-caps heading and a 13px Archivo line in `ramp-700`; under them the hi-vis "Importar ruta" when the import panel is closed (on a desk screen; the drop hint in step 1 hides while the import panel, which says it too, is open). On the right, the example plan in miniature: a placard (white, 1px ink frame) with the route name, its figures (Distancia, Desnivel +, Ritmo, Salida) and the finish clock as in the top bar, then the route's real profile drawn as the Perfil band draws it (grade blocks, ink line, the slower zone as an orange strip and outline with its pace, feed pins on the floor, km axis), and a line with "Ver el ejemplo", which opens it as a real plan. The example is the PR-M 1 Circular de la Pedriza (OpenStreetMap track, Copernicus elevation; `public/examples/pedriza.gpx`); its figures come from `src/lib/examplePlan.ts` and a test keeps the finish time equal to what the engine computes. Above, the empty map frames the example's own ground (La Pedriza) with its route drawn as dashed ink on a white casing, a suggestion rather than a loaded route; it sits clear of the import panel on desktop, its tooltip reads "Ruta de ejemplo · Ver el ejemplo" and a click opens the plan, like the placard's button. On a phone the placard comes first, its clock becomes a full-width strip under the name, and the hi-vis "Importar ruta" moves beside "Ver el ejemplo" at its foot, so the first screen ends on the way in; the band takes about 62% of the screen there. On a first visit on desktop the import panel opens by itself; on a phone it stays closed.

### Shortcuts help

A square 24px ink-framed "?" key at the right of the profile toolbar (and the "?" key itself) opens a square ink-framed popover: how the plan is computed, then a list of `kbd` keys (square, ink-framed, Narrow figures) and what they do. It inverts to ink on hover. There is no tour: hints live where the action is.

## Do's and Don'ts

### Do:

- **Do** mark selection and active state with barrier tape (`repeating-linear-gradient(-45deg, #d22630 0 6px, #fff 6px 12px)`), and nothing else with it.
- **Do** keep hi-vis behind one primary action per screen, always with ink text.
- **Do** take every chrome grey from the 11-step ramp.
- **Do** set every figure, label and button in Archivo Narrow, labels and buttons in capitals at 0.08em; sentences in Archivo.
- **Do** write editable values on a dotted ink rule that turns solid on focus and tape red on error.
- **Do** frame anything floating over the map in 1px ink with square corners and no shadow.
- **Do** colour plan data by the Data Colour Rule, the same on map, profile, sheet, inspector and hover card, and give every data colour a legend or text label.
- **Do** show removed items struck through in the undo notice instead of asking for confirmation.
- **Do** keep the app light only. The dark variant is bound to a `.dark` class the app never sets.

### Don't:

- **Don't** bring back grey panels, rounded input boxes or a single blue accent: the category default this world replaced.
- **Don't** round corners on chrome. Circles are for points on the course only.
- **Don't** put shadows on bars, the band, panels, cards or popovers. Only map marks are lifted.
- **Don't** use tape stripes as decoration, a divider or a heading underline, and don't use tape red for anything but selection, danger and errors.
- **Don't** add a second hi-vis element, or put white text on hi-vis.
- **Don't** introduce greys outside the ramp on chrome, or reuse a data colour for a different meaning. The altimeter ramp is for grade only.
- **Don't** draw pace zones on the map, or tint the terrain with them: zones are a strip and an outline.
- **Don't** use Strava Orange outside the Strava logo.
- **Don't** give the UI a fitness-app marketing look: no colour-wash gradient fills, neon or sporty hero styling, no illustrations.
