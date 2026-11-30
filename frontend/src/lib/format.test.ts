import { describe, expect, it } from 'vitest'
import { formatAgo, formatApproxDistance, formatNearby, formatPlanTime, staleLabel, timeLabel } from './format'
import { roundToCell, CELL_GRID_DEG } from './geo'

describe('formatApproxDistance', () => {
  it('siempre es aproximada', () => {
    expect(formatApproxDistance(812)).toBe('~800 m')
    expect(formatApproxDistance(1020)).toBe('~1 km')
    expect(formatApproxDistance(1480)).toBe('~1.5 km')
    expect(formatApproxDistance(3100)).toBe('~3 km')
  })
})

describe('formatPlanTime', () => {
  const now = Date.UTC(2026, 10, 17, 18, 0, 0)
  it('quedan N min', () => {
    expect(formatPlanTime({ expiresAt: new Date(now + 40 * 60_000).toISOString() }, now)).toBe('quedan 40 min')
  })
  it('en 1 h si aún no empieza', () => {
    const startsAt = new Date(now + 60 * 60_000).toISOString()
    expect(formatPlanTime({ startsAt, expiresAt: new Date(now + 3 * 3_600_000).toISOString() }, now)).toBe('en 1 h')
  })
})

describe('timeLabel', () => {
  it('formato 7:00 am', () => {
    expect(timeLabel(new Date(2026, 10, 21, 7, 0).toISOString())).toBe('7:00 am')
    expect(timeLabel(new Date(2026, 10, 21, 17, 0).toISOString())).toBe('5:00 pm')
  })
})

describe('roundToCell', () => {
  it('redondea a la cuadrícula de zona', () => {
    const r = roundToCell({ lat: 20.67513, lng: -103.36487 })
    expect(Math.abs(r.lat / CELL_GRID_DEG - Math.round(r.lat / CELL_GRID_DEG))).toBeLessThan(1e-6)
    expect(r).toEqual({ lat: 20.676, lng: -103.364 })
  })
})

describe('formatNearby y staleLabel', () => {
  it('rangos de cercanía de una persona', () => {
    expect([100, 300, 700, 1500, 4000, 8000].map(formatNearby)).toEqual(['a menos de 250 m', 'a menos de 500 m', 'a menos de 1 km', 'a menos de 3 km', 'a menos de 5 km', 'a unos 8 km'])
  })
  it('"en vivo" y "actualizado" nunca se contradicen: el corte es el mismo (2 min, lo que el servidor da por actual)', () => {
    const now = Date.now()
    const at = (min: number) => new Date(now - min * 60_000).toISOString()
    expect(staleLabel(at(1), now)).toBe('')
    expect(formatAgo(at(1), now)).toBe('en vivo')
    expect(staleLabel(at(3), now)).toBe('actualizado hace 3 min')
    expect(formatAgo(at(3), now)).toBe('hace 3 min')
    expect(staleLabel(at(12), now)).toBe('actualizado hace 12 min')
  })
})

describe('formatLastSeen', async () => {
  const { formatLastSeen } = await import('./format')
  const now = new Date(2026, 10, 19, 18, 0).getTime()
  it('conectado: en vivo; desconectado: última ubicación y hace cuánto', () => {
    expect(formatLastSeen(100, new Date(now - 30_000).toISOString(), now)).toBe('a 100 m, ahora')
    expect(formatLastSeen(800, new Date(now - 15 * 60_000).toISOString(), now)).toBe('Última ubicación a 800 m, hace 15 min')
  })
})

import { cleanTitle } from './format'
describe('cleanTitle', () => {
  it('quita el punto final y respeta los puntos suspensivos', () => {
    expect(cleanTitle('Correr en Metropolitano.')).toBe('Correr en Metropolitano')
    expect(cleanTitle('  Café con Ana.  ')).toBe('Café con Ana')
    expect(cleanTitle('¿Vamos...')).toBe('¿Vamos...')
    expect(cleanTitle('Sin punto')).toBe('Sin punto')
  })
})

describe('etiquetas de los selectores de fecha y hora', () => {
  it('fecha y hora legibles, sin depender de la zona horaria', async () => {
    const { dateInputLabel, timeInputLabel } = await import('./format')
    expect(dateInputLabel('2030-05-17')).toBe('vie 17 may 2030')
    expect(dateInputLabel('')).toBe('')
    expect(timeInputLabel('18:30')).toBe('6:30 pm')
    expect(timeInputLabel('00:05')).toBe('12:05 am')
    expect(timeInputLabel('')).toBe('')
  })
})
