import { t } from '../i18n'
import { usePlans } from '../state/PlansContext'
import { useStrava } from '../state/StravaContext'
import { useTrackContext } from '../state/TrackContext'
import { ToolButton } from './ui'

export const TIMELINE_SECTION_CLASS = 'flex shrink-0 flex-col border-t border-ink bg-board'
export const TIMELINE_PROFILE_BAND_HEIGHT = 'h-[clamp(260px,46dvh,420px)] sm:h-[clamp(220px,34vh,340px)]'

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
 * to the race, and the button for the first one. */
export function FirstSteps() {
  const { state, dispatch } = useTrackContext()
  const { status: stravaStatus } = useStrava()
  const { plans, setDrawerOpen } = usePlans()
  const activeCount = plans.filter((p) => !p.archivedAt).length
  return (
    <section
      className={`${TIMELINE_SECTION_CLASS} ${TIMELINE_PROFILE_BAND_HEIGHT} items-center overflow-y-auto px-4 pt-6 pb-4 sm:pt-8`}
    >
      <div className="w-full max-w-3xl">
        <ol className="grid gap-x-8 gap-y-3 sm:grid-cols-3">
          {FIRST_STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-3">
              <span className="font-mono text-2xl leading-none font-bold text-ink">{i + 1}</span>
              <div>
                <h2 className="label-caps text-sm text-ink">{step.title}</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-pretty text-gray-600">
                  {step.text}
                  {step.pointerText && <span className="pointer-coarse:hidden">{step.pointerText}</span>}
                </p>
              </div>
            </li>
          ))}
        </ol>
        {!state.ui.importPanelOpen && (
          <div className="mt-4 flex flex-wrap items-center gap-2.5 pl-6">
            <ToolButton
              primary
              data-import-opener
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
    </section>
  )
}
