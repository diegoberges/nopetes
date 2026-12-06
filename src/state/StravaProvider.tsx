import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { disconnectStrava, fetchStravaAthlete, type StravaAthlete } from '../lib/strava'
import { StravaContext, type StravaStatus } from './StravaContext'
import { t } from '../i18n'

/** The OAuth callback sets a non-httpOnly `strava_connected=1` flag next to the real
 * (httpOnly) session cookie, so we know synchronously whether it's worth asking for the
 * athlete profile. The token itself is never readable from JS. */
function hasConnectedFlag(): boolean {
  return document.cookie.split('; ').includes('strava_connected=1')
}

export function StravaProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [status, setStatus] = useState<StravaStatus>(() => (hasConnectedFlag() ? 'loading' : 'disconnected'))
  const [athlete, setAthlete] = useState<StravaAthlete | null>(null)
  const [oauthError] = useState<string | null>(() =>
    new URLSearchParams(window.location.search).get('stravaError')
      ? t('No se pudo conectar con Strava. Inténtalo de nuevo.')
      : null,
  )

  // After the OAuth redirect lands back on "/", clean the query string.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.has('stravaConnected') || params.has('stravaError')) {
      window.history.replaceState({}, '', window.location.pathname)
    }
  }, [])

  useEffect(() => {
    if (status !== 'loading') return
    let cancelled = false
    fetchStravaAthlete()
      .then((result) => {
        if (cancelled) return
        if (result) {
          setAthlete(result)
          setStatus('connected')
        } else {
          // Session expired/revoked: drop the stale flag cookie too.
          void disconnectStrava()
          setStatus('disconnected')
        }
      })
      .catch(() => {
        // Strava unreachable: keep the session, just without profile details.
        if (!cancelled) setStatus('connected')
      })
    return () => {
      cancelled = true
    }
  }, [status])

  const connect = useCallback(() => {
    window.location.href = '/api/strava/login'
  }, [])

  const markDisconnected = useCallback(() => {
    setAthlete(null)
    setStatus('disconnected')
  }, [])

  // Disconnecting starts the page over (the plan is kept in this browser): nothing fetched
  // with the old session, such as the route list or the athlete's details, survives it.
  const disconnect = useCallback(async () => {
    try {
      await disconnectStrava()
    } finally {
      window.location.replace(window.location.pathname)
    }
  }, [])

  const value = useMemo(
    () => ({ status, athlete, oauthError, connect, disconnect, markDisconnected }),
    [status, athlete, oauthError, connect, disconnect, markDisconnected],
  )

  return <StravaContext.Provider value={value}>{children}</StravaContext.Provider>
}
