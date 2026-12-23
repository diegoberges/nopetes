import { useRef } from 'react'
import { t } from '../i18n'
import { hasElevation } from '../lib/geo'
import { formatDistance, formatElevation } from '../lib/pace'
import { isExamplePlan, planContents } from '../lib/routeChange'
import { useTrackContext } from '../state/TrackContext'
import { CloseButton } from './icons'
import { useModalDialog } from './useModalDialog'

/** Asked on every change of route while a plan is open: carry the plan over or start a new one.
 * Nothing is loaded until the runner picks; closing it leaves the current route as it was. */
export function RouteChangeDialog() {
  const { state, dispatch } = useTrackContext()
  const ref = useRef<HTMLDialogElement>(null)
  const pending = state.ui.pendingRoute
  useModalDialog(ref, pending !== null)
  if (!pending) return null

  const { track, paceSecPerKm } = pending
  const contents = planContents(state)
  const choose = (plan: 'keep' | 'clean') => dispatch({ type: 'LOAD_TRACK', track, paceSecPerKm, plan })
  const cancel = () => dispatch({ type: 'CANCEL_ROUTE_CHANGE' })
  // Coming from the example, a clean plan is what you want; from your own, the plan you made.
  const example = isExamplePlan(state.planName, state.track)
  const keep = (
    <Choice
      key="keep"
      title={example ? t('Conservar el plan del ejemplo') : t('Conservar el plan')}
      text={
        contents.length > 0
          ? t('Se mantiene: {contents}. Lo que quede más allá de la meta se quita.', {
              contents: contents.join(', '),
            })
          : t('Se mantiene el nombre que le pusiste.')
      }
      initialFocus={!example}
      onClick={() => choose('keep')}
    />
  )
  const clean = (
    <Choice
      key="clean"
      title={t('Empezar de cero')}
      text={t('Un plan vacío con el nombre de la ruta nueva. Puedes deshacerlo.')}
      initialFocus={example}
      onClick={() => choose('clean')}
    />
  )

  return (
    <dialog
      ref={ref}
      aria-labelledby="route-change-title"
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={cancel}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] border border-ink bg-white p-0 text-ink backdrop:bg-ink/25 max-sm:mx-0 max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:border-x-0 max-sm:border-b-0 max-sm:pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex items-center justify-between border-b border-ink px-4 py-2.5">
        <h2 id="route-change-title" className="label-caps text-sm text-ink">
          {t('¿Qué hacemos con el plan?')}
        </h2>
        <CloseButton label={t('Cancelar y seguir con la ruta actual')} onClick={cancel} />
      </div>
      <p className="px-4 pt-3 text-[13px] leading-snug break-words text-gray-700">
        {t('Ruta nueva:')} <span className="font-semibold text-ink">{track.name}</span>
        <span className="font-mono">
          {' '}
          · {formatDistance(track.totalDistanceMeters)}
          {hasElevation(track.points) && ` · +${formatElevation(track.totalElevationGainMeters)}`}
        </span>
      </p>
      <div className="flex flex-col gap-2 px-4 pt-3 pb-4">{example ? [clean, keep] : [keep, clean]}</div>
    </dialog>
  )
}

function Choice({
  title,
  text,
  initialFocus = false,
  onClick,
}: Readonly<{ title: string; text: string; initialFocus?: boolean; onClick: () => void }>) {
  return (
    <button
      type="button"
      data-initial-focus={initialFocus || undefined}
      onClick={onClick}
      className="group border border-gray-300 bg-white px-3 py-2.5 text-left transition-colors hover:border-ink hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      <span className="label-caps block text-xs text-ink">{title}</span>
      <span className="mt-1 block text-[13px] leading-snug text-pretty text-gray-700">{text}</span>
    </button>
  )
}
