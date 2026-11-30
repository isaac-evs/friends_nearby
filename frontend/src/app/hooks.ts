import { useEffect, useState, useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router-dom'

/**
 * Estado de la pantalla que sobrevive a ir a otra y volver con "Volver": se guarda en la entrada del historial
 * (la misma donde react-router guarda `location.state`). Sirve para hojas abiertas, búsquedas escritas, etc.
 */
export function useRouteState<T>(key: string, initial: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => (window.history.state?.usr?.[key] as T | undefined) ?? initial)
  const set = (next: T) => {
    setValue(next)
    const h = window.history.state ?? {}
    window.history.replaceState({ ...h, usr: { ...(h.usr ?? {}), [key]: next } }, '')
  }
  return [value, set]
}

/** "Volver" que de verdad regresa a donde estabas; si la pantalla se abrió directo (un link), va a `fallback` en vez de salirse de la app. */
export function useBack(fallback = '/') {
  const nav = useNavigate()
  return () => { if ((window.history.state?.idx ?? 0) > 0) nav(-1); else nav(fallback, { replace: true }) }
}

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

export const useIsDesktop = () => useMediaQuery('(min-width: 1024px)')

/** `visibilitychange`: la web no comparte ubicación en segundo plano. */
export function usePageVisible(): boolean {
  const [visible, setVisible] = useState(() => document.visibilityState === 'visible')
  useEffect(() => {
    const on = () => setVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])
  return visible
}

/** Reloj que se actualiza cada `ms` (para "quedan 40 min", "hace 3 min"). */
export function useNow(ms = 30_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), ms)
    return () => window.clearInterval(id)
  }, [ms])
  return now
}

/**
 * Como `useNow`, pero devuelve SIEMPRE la hora actual al pintar (se vuelve a pintar cada `ms`).
 * Para cuentas regresivas: una hora guardada hace rato haría que "30 min" saliera como "31 min".
 */
export function useClock(ms = 30_000): number {
  useNow(ms)
  return Date.now()
}

export function useElementSize<T extends HTMLElement>() {
  const [el, setEl] = useState<T | null>(null)
  const [size, setSize] = useState({ width: 390, height: 640 })
  useEffect(() => {
    if (!el) return
    const ro = new ResizeObserver(([e]) => {
      if (e) setSize({ width: e.contentRect.width, height: e.contentRect.height })
    })
    ro.observe(el)
    setSize({ width: el.clientWidth, height: el.clientHeight })
    return () => ro.disconnect()
  }, [el])
  return [setEl, size] as const
}
