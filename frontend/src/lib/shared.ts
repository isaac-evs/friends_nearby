import type { Event, Plan } from '@/api/schemas'

export interface SharedPlace { kind: 'plan' | 'evento'; id: string; title: string; at: string }

const inPlan = (p: Plan, id: string) => p.authorId === id || !!p.memberIds?.includes(id) || !!p.roster?.some((r) => r.userId === id)

/**
 * El plan o evento donde coincidieron dos personas (el más reciente), para decir "Lo viste en…" y llevar ahí.
 * Solo sale de lo que ya está en el estado: planes y eventos donde las dos aparecen entre quienes van.
 */
export function sharedPlace(i: { me: string; other: string; plans: Plan[]; pastPlans: Plan[]; events: Event[]; attendees: Record<string, string[]> }): SharedPlace | null {
  const found: SharedPlace[] = []
  for (const p of [...i.plans, ...i.pastPlans]) if (inPlan(p, i.me) && inPlan(p, i.other)) found.push({ kind: 'plan', id: p.id, title: p.line, at: p.startsAt })
  for (const e of i.events) {
    const going = new Set([e.organizerId, ...(i.attendees[e.id] ?? [])])
    if (going.has(i.me) && going.has(i.other)) found.push({ kind: 'evento', id: e.id, title: e.title, at: e.startsAt })
  }
  return found.sort((a, b) => b.at.localeCompare(a.at))[0] ?? null
}
