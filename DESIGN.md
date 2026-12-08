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

<!-- impeccable:design-map -->

Name: No Petes
Colors: primary: tape-red #d22630; secondary: pace-faster #22c55e; tertiary: strava-orange #fc4c02; neutral: board #fbfaf7; primary: hivis #e4f53a; primary: hivis-press #d6e82c (+37 more in the sidecar)
Fonts: Archivo Narrow (display, figure-hero, figure, figure-field, figure-table, title, label); Archivo (body, axis)
Spacing: xs 4px, sm 8px, md 12px, lg 16px, xl 20px, 2xl 24px
Radius: none 0px, sm 1px, md 2px, full 9999px
North Star: "Mesa de avituallamiento"
Rules:

- The Tape Means Selected Rule. The striped tape appears only on what is selected or active: a segment, a plan row, a zone's rows, a feed pin.
- The One Vest Rule. Hi-vis sits behind one primary action per screen.
- The One Ramp Rule. Chrome greys come from the 11-step ramp and nowhere else.
- The Data Colour Rule. Green, orange, amber, sky and the altimeter ramp belong to plan data and keep the same meaning on the map, profile, plan sheet, inspector and hover card.
- The Profile Owns Pace Rule. Pace zones are drawn only on the elevation profile and the plan sheet, never on the map.
- The Placard Rule. Anything a runner would read off a placard (a time, a pace, km, metres, °C, km/h, a label, a button) is set in Archivo Narrow; whole sentences are set in Archivo.
- The One Big Number Rule. Only the finish time is set at 24px bold.
- (+2 more)
  Elevation:
- Pin: 0 1px 3px rgba(0,0,0,.35)
- Disc: 0 1px 2px rgba(0,0,0,.35)
- Halo: filter: drop-shadow(0 0 1.5px #fff) drop-shadow(0 0 1px #fff)
  Don't:
- Don't bring back grey panels, rounded input boxes or a single blue accent: the category default this world replaced.
- Don't round corners on chrome.
- Don't put shadows on bars, the band, panels, cards or popovers.
- Don't use tape stripes as decoration, a divider or a heading underline, and don't use tape red for anything but selection, danger and errors.
- Don't add a second hi-vis element, or put white text on hi-vis.
- Don't introduce greys outside the ramp on chrome, or reuse a data colour for a different meaning.
- Don't draw pace zones on the map, or tint the terrain with them: zones are a strip and an outline.
- Don't use Strava Orange outside the Strava logo.
- Don't give the UI a fitness-app marketing look: no colour-wash gradient fills, neon or sporty hero styling, no illustrations.
  Full: .impeccable/design-full.md (read a section when you need its detail)
