import { t } from '../i18n'
import { formatDecimal, formatPace, formatPaceUnit } from '../lib/pace'
import { EXAMPLE_FEEDS, EXAMPLE_RESULT, EXAMPLE_ROUTE, EXAMPLE_ZONE } from '../lib/examplePlan'
import { useOpenExample } from '../lib/useOpenExample'
import { usePlans } from '../state/PlansContext'
import { useStrava } from '../state/StravaContext'
import { useTrackContext } from '../state/TrackContext'
import { FEED_ICON_PATH, FEED_MARKER_STYLE } from './feedMarkers'
import { GRADE_BANDS, gradeRuns } from './gradeColors'
import { SegmentDisplay } from './SegmentDisplay'
import { ToolButton } from './ui'

export const TIMELINE_SECTION_CLASS = 'flex shrink-0 flex-col border-t border-ink bg-board'
export const TIMELINE_PROFILE_BAND_HEIGHT = 'h-[clamp(260px,46dvh,420px)] sm:h-[clamp(220px,34vh,340px)]'
/** Before a route the band holds the welcome, so it takes more of the screen from the empty map. */
const WELCOME_BAND_HEIGHT = 'h-[clamp(300px,62dvh,560px)] sm:h-[clamp(300px,44vh,440px)]'

const FIRST_STEPS: { title: string; text: string; pointerText?: string }[] = [
  {
    title: t('Carga la ruta'),
    text: t('Una ruta de Strava o un archivo .gpx.'),
    // Dropping a file only makes sense with a mouse.
    pointerText: ` ${t('Puedes soltarlo en cualquier parte de la página.')}`,
  },
  {
    title: t('Pon tu ritmo o tu tiempo'),
    text: t('Verás a qué hora pasas por cada punto y el tiempo que se espera allí.'),
  },
  {
    title: t('Marca zonas y avituallamientos'),
    text: t('Sobre el perfil. Luego imprime la hoja, cópiala o pásala a tu Garmin.'),
  },
]

/** The band before any route is loaded: the three steps from nothing to a plan you can take
 * to the race, and the example plan in miniature, which opens as a real plan. */
export function FirstSteps() {
  return (
    <section
      className={`${TIMELINE_SECTION_CLASS} ${WELCOME_BAND_HEIGHT} items-center overflow-y-auto px-4 pt-6 pb-6 sm:px-6 sm:pt-8`}
    >
      <div className="grid w-full max-w-5xl items-start gap-x-14 gap-y-7 lg:grid-cols-[minmax(0,4fr)_minmax(0,6fr)]">
        <Steps />
        {/* On a phone the example comes first: it shows what the steps lead to. */}
        <ExampleCard className="max-lg:order-first" />
      </div>
    </section>
  )
}

/** The steps as the stops of a course: each number on an ink km-marker, joined by a dotted
 * rule like the route between them. */
function Steps() {
  const { state, dispatch } = useTrackContext()
  const { status: stravaStatus } = useStrava()
  const { plans, setDrawerOpen } = usePlans()
  const activeCount = plans.filter((p) => !p.archivedAt).length
  return (
    <div>
      <ol>
        {FIRST_STEPS.map((step, i) => (
          <li key={step.title} className="relative flex gap-4 pb-5 last:pb-0">
            {i < FIRST_STEPS.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute top-8 bottom-1 left-[13px] border-l-[1.5px] border-dotted border-ink/60"
              />
            )}
            <span className="grid size-7 shrink-0 place-items-center bg-ink font-mono text-base leading-none font-bold text-board">
              {i + 1}
            </span>
            <div className="pt-0.5">
              <h2 className="label-caps text-base leading-tight text-ink sm:text-sm">{step.title}</h2>
              <p className="mt-1 max-w-[44ch] text-[13px] leading-relaxed text-pretty text-gray-700">
                {step.text}
                {/* The open import panel says it already. */}
                {step.pointerText && !state.ui.importPanelOpen && (
                  <span className="pointer-coarse:hidden">{step.pointerText}</span>
                )}
              </p>
            </div>
          </li>
        ))}
      </ol>
      {!state.ui.importPanelOpen && (
        <div className="mt-5 flex flex-wrap items-center gap-2.5 pl-11">
          {/* On a phone it sits under the example instead, in the first screen. */}
          <ToolButton
            primary
            data-import-opener
            className="max-sm:hidden"
            onClick={() => dispatch({ type: 'SET_IMPORT_PANEL_OPEN', open: true })}
          >
            {t('Importar ruta')}
          </ToolButton>
          {stravaStatus === 'connected' && activeCount > 0 && (
            <ToolButton onClick={() => setDrawerOpen(true)}>
              {t('Abrir uno de mis planes ({n})', { n: activeCount })}
            </ToolButton>
          )}
        </div>
      )}
    </div>
  )
}

/** The example plan in miniature: its figures and finish clock, the profile with its zone and
 * feeds as the Perfil band draws them, and the button that opens it as a real plan. */
function ExampleCard({ className = '' }: Readonly<{ className?: string }>) {
  const { open, status } = useOpenExample()
  const { state, dispatch } = useTrackContext()

  return (
    <article className={`border border-ink bg-white ${className}`}>
      <div className="flex items-stretch border-b border-ink max-sm:flex-col">
        <div className="min-w-0 flex-1 px-4 py-3">
          <h2 className="label-caps text-base leading-tight text-ink sm:text-sm">{EXAMPLE_ROUTE.name}</h2>
          <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 max-sm:gap-x-4">
            <Figure label={t('Distancia')} value={formatDecimal(EXAMPLE_ROUTE.distanceKm, 1)} unit="km" />
            <Figure label={t('Desnivel +')} value={String(EXAMPLE_ROUTE.gainMeters)} unit="m" />
            <Figure label={t('Ritmo')} value={formatPace(EXAMPLE_RESULT.paceSecPerKm)} unit="/km" />
            <Figure label={t('Salida')} value={t('Dom {time}', { time: EXAMPLE_RESULT.start })} />
          </dl>
        </div>
        {/* The finish clock, as in the top bar: the number the plan is for. */}
        <div className="flex flex-col justify-center gap-1.5 bg-ink px-4 max-sm:flex-row max-sm:items-center max-sm:justify-between max-sm:py-2.5 sm:px-5">
          <span className="label-caps text-[11px] text-board/70">{t('Tiempo total')}</span>
          <SegmentDisplay text={EXAMPLE_RESULT.finish} className="text-2xl text-clock" />
          <span className="sr-only">{EXAMPLE_RESULT.finish}</span>
        </div>
      </div>
      <MiniProfile />
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-gray-200 px-4 py-3">
        <p className="max-w-[42ch] text-[13px] leading-snug text-pretty text-gray-700">
          {status === 'error'
            ? t('No se pudo cargar el ejemplo. Prueba otra vez.')
            : t('Ábrelo y mira a qué hora pasa por cada punto, con qué tiempo y dónde comer.')}
        </p>
        <div className="flex gap-2.5">
          <ToolButton onClick={() => void open()} disabled={status === 'loading'}>
            {status === 'loading' ? t('Abriendo…') : t('Ver el ejemplo')}
          </ToolButton>
          {/* A phone's first screen ends here, so the way in to your own route does too. */}
          {!state.ui.importPanelOpen && (
            <ToolButton
              primary
              data-import-opener
              className="sm:hidden"
              onClick={() => dispatch({ type: 'SET_IMPORT_PANEL_OPEN', open: true })}
            >
              {t('Importar ruta')}
            </ToolButton>
          )}
        </div>
      </div>
    </article>
  )
}

function Figure({ label, value, unit }: Readonly<{ label: string; value: string; unit?: string }>) {
  return (
    <div>
      <dt className="label-caps text-[11px] text-gray-600">{label}</dt>
      <dd className="font-mono text-base leading-tight font-semibold text-ink">
        {value}
        {unit && <span className="label-caps ml-0.5 text-[11px] text-gray-700">{unit}</span>}
      </dd>
    </div>
  )
}

/** The example route's profile drawn like the Perfil band: grade blocks in the altimeter colours
 * under an ink line, the slower zone as an orange strip and outline, feed pins on the floor and
 * a km axis. */
function MiniProfile() {
  const ele = EXAMPLE_ROUTE.profile
  const km = EXAMPLE_ROUTE.distanceKm
  const step = (km * 1000) / (ele.length - 1)
  const distances = ele.map((_, i) => i * step)
  const grades = ele.map((e, i) => (i === 0 ? 0 : ((e - ele[i - 1]) / step) * 100))
  const runs = gradeRuns(distances, grades, 700)
  const W = 560
  const top = 14
  const floor = 118
  const H = 138
  const min = Math.min(...ele) - 140
  const max = Math.max(...ele)
  const xi = (i: number) => (i / (ele.length - 1)) * W
  const xk = (k: number) => (k / km) * W
  const y = (e: number) => floor - ((e - min) / (max - min)) * (floor - top)
  const line = ele.map((e, i) => `${xi(i)},${y(e)}`).join(' ')
  const zoneColor = '#f97316'
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" aria-hidden="true">
      {runs.map((run) => (
        <polygon
          key={run.start}
          points={`${xi(run.start)},${floor} ${ele
            .slice(run.start, run.end + 1)
            .map((e, k) => `${xi(run.start + k)},${y(e)}`)
            .join(' ')} ${xi(run.end)},${floor}`}
          fill={GRADE_BANDS[run.band].color}
          fillOpacity={0.55}
        />
      ))}
      <polyline points={line} fill="none" stroke="#141414" strokeWidth={1.5} strokeLinejoin="round" />
      {/* The zone: a strip on top carrying its pace, an outline down to the floor. */}
      <rect
        x={xk(EXAMPLE_ZONE.fromKm)}
        y={0}
        width={xk(EXAMPLE_ZONE.toKm) - xk(EXAMPLE_ZONE.fromKm)}
        height={floor}
        fill={zoneColor}
        fillOpacity={0.06}
        stroke={zoneColor}
        strokeWidth={1}
      />
      <rect
        x={xk(EXAMPLE_ZONE.fromKm)}
        y={0}
        width={xk(EXAMPLE_ZONE.toKm) - xk(EXAMPLE_ZONE.fromKm)}
        height={4}
        fill={zoneColor}
      />
      <text
        x={(xk(EXAMPLE_ZONE.fromKm) + xk(EXAMPLE_ZONE.toKm)) / 2}
        y={15}
        textAnchor="middle"
        className="font-mono text-[10px] font-semibold max-sm:hidden"
        fill="#a85400"
      >
        {formatPaceUnit(EXAMPLE_ZONE.paceSecPerKm)}
      </text>
      <line x1={0} x2={W} y1={floor} y2={floor} stroke="#cdccc5" />
      {[0, 5, 10, 15, 20].map((k) => (
        <text
          key={k}
          x={Math.max(xk(k), 2)}
          y={H - 6}
          textAnchor={k === 0 ? 'start' : 'middle'}
          className="text-[10px] max-sm:hidden"
          fill="#6f6e68"
        >
          {k} km
        </text>
      ))}
      {EXAMPLE_FEEDS.map((feed) => (
        <g key={feed.km} transform={`translate(${xk(feed.km)} ${floor - 11})`}>
          <circle r={8.5} fill={FEED_MARKER_STYLE[feed.type].color} stroke="#fff" strokeWidth={1.5} />
          <path d={FEED_ICON_PATH[feed.type]} fill="#fff" transform="translate(-5.5 -5.5) scale(0.6875)" />
        </g>
      ))}
    </svg>
  )
}
