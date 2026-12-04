import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Spinner } from 'flowbite-react'
import { t } from '../i18n'
import { formatDistance, formatElevation, formatPace } from '../lib/pace'
import { useMediaQuery } from '../lib/useMediaQuery'
import { usePlans } from '../state/PlansContext'
import { useStrava } from '../state/StravaContext'
import { useTrackContext } from '../state/TrackContext'
import { CommitInput } from './CommitInput'
import { fieldClass, segmentClass } from './fieldStyles'
import { CloseButton } from './icons'
import { StravaConnectButton } from './StravaAccount'
import { ToolButton } from './ui'

type PlansTab = 'active' | 'archived'

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function formatRaceDate(iso: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : iso
}

export function PlansDrawer() {
  const { status: stravaStatus, athlete, disconnect } = useStrava()
  const { state, dispatch } = useTrackContext()
  const {
    plans,
    plansLoading,
    plansError,
    activePlanId,
    saveStatus,
    recentlySaved,
    saveError,
    hasUnsavedLocalWork,
    drawerOpen,
    setDrawerOpen,
    refreshPlans,
    openPlan,
    reloadActivePlan,
    saveNow,
    startNewPlan,
    duplicateSavedPlan,
    toggleArchivePlan,
    removePlan,
  } = usePlans()

  const docked = useMediaQuery('(max-width: 639px)')
  const dialogRef = useRef<HTMLDivElement>(null)
  const [tab, setTab] = useState<PlansTab>('active')
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [pendingNav, setPendingNav] = useState<{ kind: 'new' } | { kind: 'open'; id: string } | null>(null)
  const [notesOpen, setNotesOpen] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  // Accessible modal dialog: move focus inside on open, trap Tab, close on Escape,
  // and return focus to the opener button on close.
  useEffect(() => {
    if (!drawerOpen) return
    const previous = document.activeElement as HTMLElement | null
    const focusables = () =>
      [
        ...(dialogRef.current?.querySelectorAll<HTMLElement>(
          'button, a[href], input, textarea, [tabindex="0"]',
        ) ?? []),
      ].filter((el) => !el.hasAttribute('disabled'))

    const frame = requestAnimationFrame(() => {
      const list = focusables()
      ;(list[1] ?? list[0])?.focus()
    })

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setDrawerOpen(false)
        return
      }
      if (e.key !== 'Tab') return
      const list = focusables()
      if (list.length === 0) return
      const first = list[0]
      const last = list[list.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', onKey)
      const opener = document.querySelector<HTMLElement>('[data-plans-opener]')
      ;(opener ?? previous)?.focus()
    }
  }, [drawerOpen, setDrawerOpen])

  const activePlans = useMemo(() => plans.filter((p) => !p.archivedAt), [plans])
  const archivedPlans = useMemo(() => plans.filter((p) => Boolean(p.archivedAt)), [plans])

  const visiblePlans = useMemo(() => {
    const base = tab === 'active' ? activePlans : archivedPlans
    const q = normalizeText(search.trim())
    if (!q) return base
    return base.filter(
      (p) => normalizeText(p.name).includes(q) || normalizeText(p.notes).includes(q),
    )
  }, [tab, activePlans, archivedPlans, search])

  if (!drawerOpen) return null

  const isConnected = stravaStatus === 'connected'

  async function runAction(id: string, errorMessage: string, fn: () => Promise<void>) {
    setBusyId(id)
    setActionError(null)
    try {
      await fn()
    } catch {
      setActionError(errorMessage)
    } finally {
      setBusyId(null)
    }
  }

  async function executePending(action: { kind: 'new' } | { kind: 'open'; id: string }, discard: boolean) {
    setPendingNav(null)
    if (action.kind === 'new') {
      startNewPlan()
      return
    }
    await runAction(action.id, t('No se pudo abrir el plan.'), async () => {
      await openPlan(action.id, { discardChanges: discard })
    })
  }

  function requestOpenPlan(id: string) {
    if (hasUnsavedLocalWork) {
      setPendingNav({ kind: 'open', id })
      return
    }
    void runAction(id, t('No se pudo abrir el plan.'), async () => {
      await openPlan(id)
    })
  }

  function requestNewPlan() {
    if (hasUnsavedLocalWork) {
      setPendingNav({ kind: 'new' })
      return
    }
    if (activePlanId && saveStatus === 'dirty') {
      void saveNow().then((ok) => {
        if (ok) startNewPlan()
      })
      return
    }
    startNewPlan()
  }

  function onTabKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    const next: PlansTab = tab === 'active' ? 'archived' : 'active'
    setTab(next)
    document.getElementById(`plans-tab-${next}`)?.focus()
  }

  const athleteName = athlete ? `${athlete.firstName} ${athlete.lastName}`.trim() : 'Strava'

  const panel = (
    <>
      {docked && (
        <button
          type="button"
          tabIndex={-1}
          aria-label={t('Cerrar')}
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-[1240] bg-ink/10"
        />
      )}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="plans-drawer-title"
        className="fixed inset-x-0 bottom-0 z-[1250] flex max-h-[85dvh] flex-col border-t border-ink bg-white pb-[env(safe-area-inset-bottom)] sm:fixed sm:top-16 sm:right-3 sm:bottom-3 sm:left-auto sm:max-h-none sm:w-[min(28rem,calc(100vw-1.5rem))] sm:border sm:pb-0"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-ink px-4 py-2.5">
          <h2 id="plans-drawer-title" className="label-caps text-sm text-ink">
            {t('Mis planes')}
          </h2>
          <div className="flex items-center gap-2">
            <ToolButton onClick={requestNewPlan}>{t('Nuevo plan')}</ToolButton>
            <CloseButton label={t('Cerrar')} onClick={() => setDrawerOpen(false)} />
          </div>
        </div>

        {/* Fixed above the scrollable list so unsaved-changes confirmation is never scrolled out of view */}
        {pendingNav && (
          <div role="alert" className="shrink-0 border-b border-ink bg-[#ffffff] px-4 py-3 text-xs text-ink">
            <p className="font-semibold">
              {t('Tienes cambios sin guardar en el plan actual.')}
            </p>
            <p className="mt-0.5 text-gray-600">
              {t('Si continúas sin guardar, se perderán los cambios de este borrador.')}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {isConnected && saveStatus !== 'conflict' && (
                <ToolButton
                  className="border-ink"
                  disabled={saveStatus === 'saving'}
                  onClick={() =>
                    void saveNow().then((ok) => {
                      if (ok) void executePending(pendingNav, false)
                    })
                  }
                >
                  {t('Guardar y continuar')}
                </ToolButton>
              )}
              <button
                type="button"
                onClick={() => void executePending(pendingNav, true)}
                className="label-caps inline-flex items-center border border-tape bg-white px-2.5 py-1 text-[11px] text-tape transition-colors hover:bg-tape hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink pointer-coarse:min-h-9 pointer-coarse:px-3"
              >
                {t('Descartar y continuar')}
              </button>
              <ToolButton onClick={() => setPendingNav(null)}>{t('Cancelar')}</ToolButton>
            </div>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {/* Current plan metadata & collapsible notes — keeps the plans list immediately visible */}
          {state.track && (
            <section className="mb-4 border-b border-gray-200 pb-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="label-caps text-[11px] text-gray-600">
                  {activePlanId ? t('Plan actual') : t('Borrador local')}
                </span>
                {isConnected && (
                  <div role="status" aria-live="polite" className="flex items-center gap-2">
                    {!activePlanId ? (
                      <ToolButton
                        className="border-ink"
                        disabled={saveStatus === 'saving'}
                        onClick={() => void saveNow()}
                      >
                        {saveStatus === 'saving' ? t('Guardando…') : t('Guardar plan')}
                      </ToolButton>
                    ) : saveStatus === 'saving' ? (
                      <span className="label-caps inline-flex items-center gap-1.5 text-[11px] text-gray-500">
                        <Spinner size="xs" /> {t('Guardando…')}
                      </span>
                    ) : saveStatus === 'dirty' || saveStatus === 'error' ? (
                      <ToolButton onClick={() => void saveNow()}>{t('Guardar')}</ToolButton>
                    ) : recentlySaved ? (
                      <span className="label-caps text-[11px] text-ink">{t('Guardado')}</span>
                    ) : null}
                  </div>
                )}
              </div>

              {saveStatus === 'conflict' && (
                <div role="alert" className="mb-3 border border-tape bg-white p-2.5 text-xs text-ink">
                  <p className="font-medium text-tape">
                    {saveError ?? t('Este plan se modificó en otra pestaña o dispositivo.')}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <ToolButton onClick={() => void reloadActivePlan()}>
                      {t('Recargar versión')}
                    </ToolButton>
                    <ToolButton onClick={() => void saveNow({ force: true })}>
                      {t('Sobrescribir')}
                    </ToolButton>
                  </div>
                </div>
              )}

              {saveStatus === 'error' && saveError && (
                <p role="alert" className="mb-2.5 text-xs text-tape">
                  {saveError}
                </p>
              )}

              <div className="flex items-end justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <label htmlFor="drawer-plan-name" className="label-caps block text-[11px] text-gray-600">
                    {t('Nombre del plan')}
                  </label>
                  <CommitInput
                    id="drawer-plan-name"
                    variant="text"
                    placeholder={state.track.name}
                    maxLength={200}
                    value={state.planName || state.track.name}
                    format={(v) => v}
                    parse={(text) => text.trim() || state.track!.name}
                    invalidMessage=""
                    onCommit={(name) => dispatch({ type: 'SET_PLAN_NAME', name })}
                    className="mt-1"
                  />
                </div>
                <button
                  type="button"
                  aria-expanded={notesOpen}
                  onClick={() => setNotesOpen((v) => !v)}
                  className="label-caps shrink-0 pb-0.5 text-[11px] text-gray-600 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  {notesOpen
                    ? t('Ocultar notas')
                    : state.planNotes.trim()
                      ? t('Notas · editar')
                      : t('Añadir notas')}
                </button>
              </div>

              {notesOpen && (
                <label className="mt-3 block">
                  <span className="label-caps text-[11px] text-gray-600">{t('Notas')}</span>
                  <textarea
                    rows={3}
                    value={state.planNotes}
                    maxLength={10000}
                    placeholder={t('Material, estrategia, notas para asistencia…')}
                    onChange={(e) => dispatch({ type: 'SET_PLAN_NOTES', notes: e.target.value })}
                    className={`${fieldClass('text')} mt-1 resize-y leading-relaxed`}
                  />
                </label>
              )}
            </section>
          )}

          {!isConnected ? (
            <div className="border border-gray-200 p-4 text-center">
              <p className="mb-3 text-xs text-gray-700">
                {t('Conecta tu cuenta de Strava para guardar varios planes y editarlos desde cualquier dispositivo.')}
              </p>
              <StravaConnectButton />
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-gray-200">
                <div
                  role="tablist"
                  aria-label={t('Filtrar planes')}
                  onKeyDown={onTabKeyDown}
                  className="flex"
                >
                  <button
                    id="plans-tab-active"
                    type="button"
                    role="tab"
                    aria-selected={tab === 'active'}
                    aria-controls="plans-tab-panel"
                    tabIndex={tab === 'active' ? 0 : -1}
                    onClick={() => setTab('active')}
                    className={segmentClass(tab === 'active')}
                  >
                    {t('Activos')} ({activePlans.length})
                  </button>
                  <button
                    id="plans-tab-archived"
                    type="button"
                    role="tab"
                    aria-selected={tab === 'archived'}
                    aria-controls="plans-tab-panel"
                    tabIndex={tab === 'archived' ? 0 : -1}
                    onClick={() => setTab('archived')}
                    className={segmentClass(tab === 'archived')}
                  >
                    {t('Archivados')} ({archivedPlans.length})
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => void refreshPlans()}
                  className="label-caps text-[11px] text-gray-600 hover:text-tape focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  {t('Actualizar')}
                </button>
              </div>

              <div id="plans-tab-panel" role="tabpanel" aria-labelledby={`plans-tab-${tab}`}>
                {plans.length > 3 && (
                  <input
                    type="search"
                    aria-label={t('Buscar plan…')}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t('Buscar plan…')}
                    className={`${fieldClass('text')} mt-3 w-full`}
                  />
                )}

                {(plansError || actionError) && (
                  <p role="alert" className="mt-2.5 text-xs text-tape">
                    {plansError ?? actionError}
                  </p>
                )}

                {plansLoading && plans.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 py-8 text-xs text-gray-500">
                    <Spinner size="sm" /> {t('Cargando planes…')}
                  </div>
                ) : visiblePlans.length === 0 ? (
                  <div className="py-6 text-center text-xs text-gray-500">
                    {search.trim() ? (
                      <>
                        <p>{t('Ningún plan coincide con «{q}».', { q: search.trim() })}</p>
                        <button
                          type="button"
                          onClick={() => setSearch('')}
                          className="label-caps mt-2 text-[11px] text-ink underline underline-offset-4 hover:text-tape focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                        >
                          {t('Limpiar búsqueda')}
                        </button>
                      </>
                    ) : (
                      <p>
                        {tab === 'active'
                          ? t('Aún no tienes planes guardados. Carga una ruta y pulsa «Guardar plan».')
                          : t('No tienes planes archivados.')}
                      </p>
                    )}
                  </div>
                ) : (
                  <ul className="mt-3 divide-y divide-gray-200 border border-gray-200">
                    {visiblePlans.map((plan) => {
                      const isActive = plan.id === activePlanId
                      const isBusy = busyId === plan.id
                      const isConfirmingDelete = confirmDeleteId === plan.id
                      const meta = [
                        formatDistance(plan.totalDistanceMeters),
                        formatElevation(plan.totalElevationGainMeters),
                        plan.globalPaceSecPerKm ? `${formatPace(plan.globalPaceSecPerKm)}/km` : null,
                        plan.raceDate ? formatRaceDate(plan.raceDate) : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')
                      return (
                        <li
                          key={plan.id}
                          className={
                            isActive
                              ? 'relative bg-[#ffffff] px-3 py-3.5 before:tape before:absolute before:inset-x-0 before:top-0 before:h-[3px] after:tape after:absolute after:inset-x-0 after:bottom-0 after:h-[3px]'
                              : 'bg-white px-3 py-3 hover:bg-gray-50'
                          }
                        >
                          {isActive ? (
                            <div className="min-w-0">
                              <div className="flex items-baseline justify-between gap-2">
                                <p
                                  className="label-caps truncate text-sm tracking-[0.04em] text-ink"
                                  title={plan.name}
                                >
                                  {plan.name}
                                </p>
                                <span className="label-caps shrink-0 text-[11px] text-ink">
                                  {t('Abierto')}
                                </span>
                              </div>
                              <p className="mt-0.5 font-mono text-xs text-gray-600 tabular-nums">
                                {meta}
                              </p>
                              {plan.notes && (
                                <p className="mt-1 line-clamp-2 text-xs text-gray-600">{plan.notes}</p>
                              )}
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => requestOpenPlan(plan.id)}
                              className="group block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-wait disabled:opacity-50"
                            >
                              <div className="flex items-baseline justify-between gap-2">
                                <p
                                  className="label-caps truncate text-sm tracking-[0.04em] text-ink group-hover:text-tape"
                                  title={plan.name}
                                >
                                  {plan.name}
                                </p>
                                <span className="label-caps shrink-0 text-[11px] text-gray-500 group-hover:text-tape">
                                  {isBusy ? t('Abriendo…') : t('Abrir')}
                                </span>
                              </div>
                              <p className="mt-0.5 font-mono text-xs text-gray-600 tabular-nums">
                                {meta}
                              </p>
                              {plan.notes && (
                                <p className="mt-1 line-clamp-2 text-xs text-gray-600">{plan.notes}</p>
                              )}
                            </button>
                          )}

                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                            <ToolButton
                              disabled={isBusy}
                              aria-label={`${t('Duplicar')} ${plan.name}`}
                              onClick={() =>
                                void runAction(plan.id, t('No se pudo duplicar el plan.'), () =>
                                  duplicateSavedPlan(plan.id, false),
                                )
                              }
                            >
                              {t('Duplicar')}
                            </ToolButton>
                            <ToolButton
                              disabled={isBusy}
                              aria-label={`${plan.archivedAt ? t('Restaurar') : t('Archivar')} ${plan.name}`}
                              onClick={() =>
                                void runAction(plan.id, t('No se pudo actualizar el plan.'), () =>
                                  toggleArchivePlan(plan.id, !plan.archivedAt),
                                )
                              }
                            >
                              {plan.archivedAt ? t('Restaurar') : t('Archivar')}
                            </ToolButton>
                            {isConfirmingDelete ? (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  aria-label={`${t('Confirmar')}: ${plan.name}`}
                                  onClick={() => {
                                    setConfirmDeleteId(null)
                                    void runAction(plan.id, t('No se pudo eliminar el plan.'), () =>
                                      removePlan(plan.id),
                                    )
                                  }}
                                  className="label-caps inline-flex items-center border border-tape bg-white px-2.5 py-1 text-[11px] text-tape transition-colors hover:bg-tape hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-40 pointer-coarse:min-h-9 pointer-coarse:px-3"
                                >
                                  {t('Confirmar')}
                                </button>
                                <ToolButton onClick={() => setConfirmDeleteId(null)}>
                                  {t('Cancelar')}
                                </ToolButton>
                              </>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                aria-label={`${t('Eliminar')} ${plan.name}`}
                                onClick={() => setConfirmDeleteId(plan.id)}
                                className="label-caps ml-auto px-1.5 py-1 text-[11px] text-gray-600 hover:text-tape focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-40 pointer-coarse:min-h-9"
                              >
                                {t('Eliminar')}
                              </button>
                            )}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>

        {/* Mobile account footer: ensures Strava disconnect stays reachable when TopBar hides it */}
        {isConnected && (
          <div className="flex shrink-0 items-center justify-between border-t border-gray-200 px-4 py-2.5 sm:hidden">
            <span className="label-caps truncate text-[11px] text-gray-600">
              {athleteName} · Strava
            </span>
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false)
                void disconnect()
              }}
              className="label-caps text-[11px] text-tape hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {t('Desconectar')}
            </button>
          </div>
        )}
      </div>
    </>
  )

  return docked ? createPortal(panel, document.body) : panel
}
