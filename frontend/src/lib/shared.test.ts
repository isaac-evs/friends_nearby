import { describe, expect, it } from 'vitest'
import { sharedPlace } from './shared'
import type { Event, Plan } from '@/api/schemas'

const plan = (id: string, authorId: string, memberIds: string[], startsAt: string) => ({ id, line: `Plan ${id}`, authorId, memberIds, startsAt }) as unknown as Plan
const event = (id: string, organizerId: string, startsAt: string) => ({ id, title: `Evento ${id}`, organizerId, startsAt }) as unknown as Event

describe('sharedPlace', () => {
  const base = { me: 'me', other: 'ana', plans: [] as Plan[], pastPlans: [] as Plan[], events: [] as Event[], attendees: {} as Record<string, string[]> }
  it('nada en común → null', () => { expect(sharedPlace({ ...base, plans: [plan('p1', 'bob', ['x'], '2026-01-01T10:00:00Z')] })).toBeNull() })
  it('toma el más reciente entre planes y eventos', () => {
    const r = sharedPlace({ ...base, plans: [plan('p1', 'me', ['ana'], '2026-01-01T10:00:00Z')], pastPlans: [plan('p0', 'ana', ['me'], '2025-12-01T10:00:00Z')], events: [event('e1', 'zoe', '2026-02-01T10:00:00Z')], attendees: { e1: ['me', 'ana'] } })
    expect(r).toMatchObject({ kind: 'evento', id: 'e1' })
  })
  it('un evento cuenta si ambas personas van', () => {
    expect(sharedPlace({ ...base, events: [event('e1', 'zoe', '2026-02-01T10:00:00Z')], attendees: { e1: ['ana'] } })).toBeNull()
  })
})
