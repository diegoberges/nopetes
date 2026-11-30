import { useEffect, useRef, useState } from 'react'
import { useStrava } from '../state/StravaContext'
import { useTrackContext } from '../state/TrackContext'

const STRAVA_ORANGE = '#FC4C02'

function StravaLogo({
  className = 'h-3.5 w-3.5',
  style,
}: {
  className?: string
  style?: React.CSSProperties
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} fill="currentColor" aria-hidden="true">
      <path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.463 0l-7 13.828h4.169" />
    </svg>
  )
}

/** Strava's own orange is a brand call to action: full strength only where importing is the
 * next step. With a route already loaded it steps back to a plain button with the orange logo,
 * so it doesn't outshout the plan. */
export function StravaConnectButton({ quiet = false }: Readonly<{ quiet?: boolean }>) {
  const { connect } = useStrava()
  if (quiet) {
    return (
      <button
        type="button"
        onClick={connect}
        className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
      >
        <StravaLogo className="h-3.5 w-3.5" style={{ color: STRAVA_ORANGE }} /> Conectar con Strava
      </button>
    )
  }
  return (
    <button
      type="button"
      onClick={connect}
      className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold text-white hover:brightness-110"
      style={{ background: STRAVA_ORANGE }}
    >
      <StravaLogo /> Conectar con Strava
    </button>
  )
}

/** Last item of the top bar: connect button, or the athlete's avatar + name with a small
 * account menu once connected. */
export function StravaAccount() {
  const { status, athlete, disconnect } = useStrava()
  const { state } = useTrackContext()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (status === 'disconnected') return <StravaConnectButton quiet={state.track !== null} />
  if (status === 'loading') {
    return <div className="h-8 w-8 animate-pulse rounded-full bg-gray-200" aria-label="Cargando" />
  }

  const name = athlete ? `${athlete.firstName} ${athlete.lastName}`.trim() : 'Strava'
  const initials = athlete ? `${athlete.firstName[0] ?? ''}${athlete.lastName[0] ?? ''}`.toUpperCase() : 'S'

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full py-0.5 pr-2.5 pl-0.5 hover:bg-gray-100"
      >
        <span className="relative">
          {athlete?.avatarUrl ? (
            <img src={athlete.avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-200 text-xs font-semibold text-gray-700">
              {initials}
            </span>
          )}
          <span
            className="absolute -right-0.5 -bottom-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full text-white ring-2 ring-white"
            style={{ background: STRAVA_ORANGE }}
          >
            <StravaLogo className="h-2 w-2" />
          </span>
        </span>
        <span className="hidden max-w-32 truncate text-sm font-medium text-gray-800 sm:block">
          {athlete?.firstName || name}
        </span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute top-full right-0 z-[1200] mt-2 w-56 rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
        >
          <div className="border-b border-gray-100 px-3 py-2">
            <p className="truncate text-sm font-semibold text-gray-900">{name}</p>
            <p className="text-xs text-gray-500">Conectado con Strava</p>
          </div>
          {athlete && (
            <a
              role="menuitem"
              href={`https://www.strava.com/athletes/${athlete.id}`}
              target="_blank"
              rel="noreferrer"
              className="block px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              Ver perfil en Strava
            </a>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              void disconnect()
            }}
            className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-gray-50"
          >
            Desconectar
          </button>
        </div>
      )}
    </div>
  )
}
