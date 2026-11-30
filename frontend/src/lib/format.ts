/** Formatos es-MX: distancias siempre aproximadas, tiempos relativos y fechas (en hora de México). */
import { TZ, startOfDay, wall } from '@/lib/tz'

export function formatApproxDistance(m: number): string {
  if (m < 1000) return `~${Math.max(100, Math.round(m / 100) * 100)} m`
  const km = m < 5000 ? Math.round(m / 500) / 2 : Math.round(m / 1000)
  return `~${Number.isInteger(km) ? km : km.toFixed(1)} km`
}

const MIN = 60_000

export function minutesLabel(min: number): string {
  if (min < 60) return `${Math.max(1, Math.round(min))} min`
  const h = Math.floor(min / 60)
  const rest = Math.round(min - h * 60)
  return rest >= 15 ? `${h} h ${rest} min` : `${h} h`
}

/** "quedan 40 min" / "en 1 h" para la card de un plan. */
export function formatPlanTime(plan: { startsAt?: string; expiresAt: string }, now = Date.now()): string {
  if (plan.startsAt) {
    const until = (new Date(plan.startsAt).getTime() - now) / MIN
    if (until > 1) return `en ${minutesLabel(until)}`
  }
  const left = (new Date(plan.expiresAt).getTime() - now) / MIN
  return left <= 0 ? 'terminó' : `quedan ${minutesLabel(left)}`
}

/**
 * Una ubicación está "en vivo" mientras el servidor la tiene como actual: LOCATION_TTL_SECONDS = 120 s (el latido de la app es cada 40 s,
 * cada 90 s con la pestaña oculta). Pasado ese plazo ya es una "última ubicación", y así se dice en TODAS las pantallas.
 */
export const LIVE_WINDOW_MIN = 2

/** "hace 3 min" / "en vivo". */
export function formatAgo(iso: string, now = Date.now()): string {
  const min = (now - new Date(iso).getTime()) / MIN
  if (min < LIVE_WINDOW_MIN) return 'en vivo'
  if (min < 60) return `hace ${Math.round(min)} min`
  return `hace ${Math.round(min / 60)} h`
}

/** Distancia de un amigo, ya redondeada a 100 m por el servidor: "100 m", "800 m", "1.5 km". */
export function formatFriendDistance(m: number): string {
  if (m < 1000) return `${Math.max(100, Math.round(m / 100) * 100)} m`
  const km = m < 5000 ? Math.round(m / 500) / 2 : Math.round(m / 1000)
  return `${Number.isInteger(km) ? km : km.toFixed(1)} km`
}

/**
 * Dónde y cuándo se vio por última vez a un amigo: "a 100 m · ahora" si se actualizó hace menos de 1 minuto y, si se
 * desconectó, "Última ubicación a 800 m · hace 15 min". No hay pausa: al desconectarse queda su última ubicación.
 */
export function formatLastSeen(distanceM: number, updatedAt: string, now = Date.now()): string {
  const where = `a ${formatFriendDistance(distanceM)}`
  const min = (now - new Date(updatedAt).getTime()) / MIN
  return min < LIVE_WINDOW_MIN ? `${where}, ahora` : `Última ubicación ${where}, ${formatAgo(updatedAt, now)}`
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** "hoy", "ayer" o "hace N días" (por día calendario, no por horas). */
export function formatLastVisit(iso: string, now = Date.now()): string {
  const day = (t: number) => startOfDay(t)
  const days = Math.round((day(now) - day(new Date(iso).getTime())) / 86_400_000)
  if (days <= 0) return 'hoy'
  if (days === 1) return 'ayer'
  return `hace ${days} días`
}

export function weekdayLong(iso: string): string {
  return cap(new Date(iso).toLocaleDateString('es-MX', { timeZone: TZ, weekday: 'long' }))
}
export function weekdayShort(iso: string): string {
  return cap(new Date(iso).toLocaleDateString('es-MX', { timeZone: TZ, weekday: 'short' }).replace('.', ''))
}
export function dayNumber(iso: string): string {
  return String(wall(new Date(iso).getTime()).d)
}
export function monthShortUpper(iso: string): string {
  return new Date(iso).toLocaleDateString('es-MX', { timeZone: TZ, month: 'short' }).replace('.', '').toUpperCase()
}
export function timeLabel(iso: string): string {
  return new Date(iso)
    .toLocaleTimeString('es-MX', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true })
    .replace(/\s?([ap])\.?\s?m\.?/i, (_, x: string) => ` ${x.toLowerCase()}m`)
}
/** "Sábado · 7:00 am" */
export function eventWhen(iso: string): string {
  return `${weekdayLong(iso)}, ${timeLabel(iso)}`
}
/** "Sáb 21 nov · 7:00 am" */
export function eventWhenShort(iso: string): string {
  const mon = new Date(iso).toLocaleDateString('es-MX', { timeZone: TZ, month: 'short' }).replace('.', '')
  return `${weekdayShort(iso)} ${dayNumber(iso)} ${mon}, ${timeLabel(iso)}`
}

/** "Sáb 21 nov · 7:00 am – 9:00 pm" (si termina otro día: "… – Dom 22 nov · 2:00 am"). Para eventos: inicio y FIN, no duración. */
export function eventRange(ev: { startsAt: string; endsAt: string }): string {
  const sameDay = new Date(ev.startsAt).toDateString() === new Date(ev.endsAt).toDateString()
  return `${eventWhenShort(ev.startsAt)} – ${sameDay ? timeLabel(ev.endsAt) : eventWhenShort(ev.endsAt)}`
}

/** Cercanía de una PERSONA en rangos, nunca un número exacto: "a menos de 500 m". */
export function formatNearby(m: number): string {
  if (m < 250) return 'a menos de 250 m'
  if (m < 500) return 'a menos de 500 m'
  if (m < 1000) return 'a menos de 1 km'
  if (m < 3000) return 'a menos de 3 km'
  if (m < 5000) return 'a menos de 5 km'
  return `a unos ${Math.round(m / 1000)} km`
}

/** "actualizado hace 12 min" en cuanto la ubicación deja de estar en vivo (más de 2 min); si no, cadena vacía. */
export function staleLabel(iso: string, now = Date.now()): string {
  return (now - new Date(iso).getTime()) / MIN >= LIVE_WINDOW_MIN ? `actualizado ${formatAgo(iso, now)}` : ''
}

/** Nombre de un plan o evento sin el punto final ("Correr en Metropolitano." → "Correr en Metropolitano"). Los puntos suspensivos se respetan. */
export const cleanTitle = (s: string): string => s.trim().replace(/(?<!\.)\.$/, '').trim()

/** "mié 2 dic 2026" de un valor de `<input type="date">` (YYYY-MM-DD), sin depender de la zona horaria. */
export function dateInputLabel(v: string): string {
  const d = new Date(`${v}T12:00:00Z`)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('es-MX', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).replace(/[.,]/g, '').replace(/ de /g, ' ')
}

/** "5:00 pm" de un valor de `<input type="time">` (HH:MM). */
export function timeInputLabel(v: string): string {
  const d = new Date(`1970-01-01T${v}:00Z`)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('es-MX', { timeZone: 'UTC', hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s?([ap])\.?\s?m\.?/i, (_, x: string) => ` ${x.toLowerCase()}m`)
}
