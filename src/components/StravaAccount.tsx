import { useEffect, useRef, useState } from 'react'
import { usePlans } from '../state/PlansContext'
import { useStrava } from '../state/StravaContext'
import { t } from '../i18n'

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

/** Connect button in the world's square, ink-framed style; Strava's orange lives only in its
 * logo, so the brand is recognisable without a second accent colour on the page. */
export function StravaConnectButton() {
  const { connect } = useStrava()
  return (
    <button
      type="button"
      onClick={connect}
      className="label-caps inline-flex items-center gap-1.5 border border-ink bg-white px-2.5 py-1.5 text-[11px] text-ink hover:bg-ink hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink pointer-coarse:py-2"
    >
      <StravaLogo className="h-3.5 w-3.5" style={{ color: STRAVA_ORANGE }} /> {t('Conectar con Strava')}
    </button>
  )
}

/** Last item of the top bar: connect button, or the athlete's avatar + name with a small
 * account menu once connected. */
export function StravaAccount() {
  const { status, athlete, disconnect } = useStrava()
  const { setDrawerOpen, hasUnsavedLocalWork, saveStatus } = usePlans()
  const [open, setOpen] = useState(false)
  const [confirmDisconnect, setConfirmDisconnect] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  function closeMenu() {
    setOpen(false)
    setConfirmDisconnect(false)
  }

  useEffect(() => {
    if (!open) return
    const items = () =>
      [...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]

    const frame = requestAnimationFrame(() => items()[0]?.focus())

    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) closeMenu()
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeMenu()
        triggerRef.current?.focus()
        return
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return
      const list = items()
      if (list.length === 0) return
      e.preventDefault()
      const idx = list.indexOf(document.activeElement as HTMLElement)
      if (e.key === 'Home') list[0].focus()
      else if (e.key === 'End') list[list.length - 1].focus()
      else if (e.key === 'ArrowDown') list[(idx + 1) % list.length].focus()
      else list[(idx - 1 + list.length) % list.length].focus()
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (status === 'disconnected') return <StravaConnectButton />
  if (status === 'loading') {
    return (
      <div
        role="progressbar"
        className="h-8 w-8 animate-pulse bg-gray-200 motion-reduce:animate-none"
        aria-label={t('Cargando')}
      />
    )
  }

  const name = athlete ? `${athlete.firstName} ${athlete.lastName}`.trim() : 'Strava'
  const initials = athlete ? `${athlete.firstName[0] ?? ''}${athlete.lastName[0] ?? ''}`.toUpperCase() : 'S'
  const hasPendingChanges = hasUnsavedLocalWork || saveStatus === 'dirty'

  function handleDisconnectClick() {
    if (hasPendingChanges && !confirmDisconnect) {
      setConfirmDisconnect(true)
      return
    }
    closeMenu()
    void disconnect()
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (open ? closeMenu() : setOpen(true))}
        className="flex items-center gap-2 py-0.5 pr-1 pl-0.5 hover:text-tape focus-visible:outline-2 focus-visible:outline-ink"
      >
        <span className="relative">
          {athlete?.avatarUrl ? (
            <img src={athlete.avatarUrl} alt="" className="h-8 w-8 border border-ink object-cover" />
          ) : (
            <span className="label-caps flex h-8 w-8 items-center justify-center border border-ink bg-white text-xs text-ink">
              {initials}
            </span>
          )}
          <span
            className="absolute -right-1 -bottom-1 flex h-3.5 w-3.5 items-center justify-center text-white ring-2 ring-white"
            style={{ background: STRAVA_ORANGE }}
          >
            <StravaLogo className="h-2 w-2" />
          </span>
        </span>
        <span className="label-caps hidden max-w-32 truncate text-[11px] text-ink sm:block">
          {athlete?.firstName || name}
        </span>
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          className="absolute top-full right-0 z-[1200] mt-2 w-56 border border-ink bg-white py-1"
        >
          <div className="border-b border-gray-200 px-3 py-2">
            <p className="label-caps truncate text-sm text-ink">{name}</p>
            <p className="text-xs text-gray-500">{t('Conectado con Strava')}</p>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              closeMenu()
              setDrawerOpen(true)
            }}
            className="label-caps block w-full px-3 py-2 text-left text-[11px] text-ink hover:bg-gray-100 focus-visible:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink"
          >
            {t('Mis planes')}
          </button>
          {athlete && (
            <a
              role="menuitem"
              href={`https://www.strava.com/athletes/${athlete.id}`}
              target="_blank"
              rel="noreferrer"
              className="label-caps block px-3 py-2 text-[11px] text-ink hover:bg-gray-100 focus-visible:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink"
            >
              {t('Ver perfil en Strava')}
            </a>
          )}
          {confirmDisconnect ? (
            <div className="border-t border-gray-200 px-3 py-2 text-xs text-ink">
              <p className="text-gray-600">{t('Tienes cambios sin guardar en la nube.')}</p>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleDisconnectClick}
                  className="label-caps border border-tape px-2 py-1 text-[11px] text-tape hover:bg-tape hover:text-white focus-visible:outline-2 focus-visible:outline-ink"
                >
                  {t('Desconectar igualmente')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setConfirmDisconnect(false)}
                  className="label-caps px-2 py-1 text-[11px] text-gray-600 hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
                >
                  {t('Cancelar')}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              role="menuitem"
              onClick={handleDisconnectClick}
              className="label-caps block w-full px-3 py-2 text-left text-[11px] text-tape hover:bg-gray-100 focus-visible:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink"
            >
              {t('Desconectar')}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
