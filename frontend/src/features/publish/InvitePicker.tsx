import { Check } from 'lucide-react'
import { Avatar } from '@/design'
import { useApp } from '@/app/store'
import { formatAgo, formatApproxDistance, formatLastSeen } from '@/lib/format'
import { cellDistanceM } from '@/lib/reach'
import { cn } from '@/lib/cn'

/** Máximo de invitados por plan o evento. */
export const MAX_INVITES = 10

/**
 * Invitar a amigos al crear un plan o evento. Arriba, los que están cerca de ti (con su distancia aproximada y hace cuánto se actualizó); abajo, el resto de tus amigos (sin ubicación). Les llega una invitación a Notificaciones.
 */
export function InvitePicker({ value, onChange, exclude = [], compact }: { value: string[]; onChange: (ids: string[]) => void; /** Quienes ya van o ya tienen invitación: no se ofrecen. */ exclude?: string[]; /** Dentro de una hoja que ya dice "Invitar amigos": sin título repetido ni explicaciones. */ compact?: boolean }) {
  const { state } = useApp()
  // Cerca de ti: solo amigos cercanos (de los dos) que te muestran su ubicación aproximada, con su distancia y cuándo se actualizó.
  const nearby = state.presence
    .flatMap((pr) => {
      const f = state.friendships[pr.userId]
      const u = state.users[pr.userId]
      if (!u || exclude.includes(u.id) || f?.status !== 'friends' || f.close !== 'mutual' || f.locationPaused || state.blocks.includes(u.id)) return []
      return [{ id: u.id, name: u.name, avatarUrl: u.avatarUrl, dist: cellDistanceM(pr.cell, state.location.center), ago: formatAgo(pr.updatedAt) }]
    })
    .sort((a, b) => a.dist - b.dist)
  const nearIds = new Set(nearby.map((n) => n.id))
  // Lo mismo que ve la pantalla de Amigos: a cuántos metros anda cada amigo (redondeado a 100 m, nunca coordenadas) y cuándo se actualizó.
  const seen = (id: string) => { const d = state.friendDistances.find((x) => x.userId === id); return d ? { d, text: formatLastSeen(d.distanceM, d.updatedAt) } : null }
  const others = Object.values(state.friendships)
    .filter((f) => f.status === 'friends' && !state.blocks.includes(f.userId) && !nearIds.has(f.userId) && !exclude.includes(f.userId) && state.users[f.userId])
    .map((f) => ({ u: state.users[f.userId]!, seen: seen(f.userId) }))
    // Primero quienes tienen distancia (los más cerca arriba) y luego el resto por nombre.
    .sort((a, b) => (a.seen && b.seen ? a.seen.d.distanceM - b.seen.d.distanceM : a.seen ? -1 : b.seen ? 1 : a.u.name.localeCompare(b.u.name)))

  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : value.length >= MAX_INVITES ? value : [...value, id])

  const Row = ({ id, name, src, sub }: { id: string; name: string; src?: string; sub: string }) => {
    const on = value.includes(id)
    return (
      <li>
        <button
          type="button" role="checkbox" aria-checked={on} aria-label={`Invitar a ${name}`} onClick={() => toggle(id)}
          className={cn('flex min-h-12 w-full items-center gap-3 rounded-lg border px-2.5 text-left', on ? 'border-primary bg-primary-soft' : 'border-line bg-surface')}
        >
          <Avatar userId={id} name={name} size={34} src={src} />
          <span className="flex min-w-0 flex-1 flex-col"><span className="text-sm font-bold">{name}</span><span className="text-caption text-muted">{sub}</span></span>
          <span aria-hidden="true" className={cn('flex size-6 items-center justify-center rounded-full border-2', on ? 'border-primary bg-primary text-white' : 'border-line-input text-transparent')}><Check size={14} strokeWidth={3} /></span>
        </button>
      </li>
    )
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className={cn('mb-1 text-meta font-bold', compact && 'sr-only')}>Invitar a amigos{compact ? '' : ' (opcional)'}{value.length > 0 ? `, ${value.length}` : ''}</legend>
      {nearby.length === 0 && others.length === 0 && <p className="text-caption text-muted">{exclude.length > 0 ? 'Ya invitaste a todos tus amigos.' : 'Aún no tienes amigos a quienes invitar.'}</p>}
      {nearby.length > 0 && (
        <>
          <p className="text-caption font-semibold text-muted">Cerca de ti</p>
          <ul aria-label="Amigos cerca de ti" className="flex flex-col gap-1.5">{nearby.map((n) => <Row key={n.id} id={n.id} name={n.name} src={n.avatarUrl} sub={seen(n.id)?.text ?? `a ${formatApproxDistance(n.dist)}, ${n.ago}`} />)}</ul>
        </>
      )}
      {others.length > 0 && (
        <>
          <p className="text-caption font-semibold text-muted">Otros amigos</p>
          <ul aria-label="Otros amigos" className="flex flex-col gap-1.5">{others.map(({ u, seen: s }) => <Row key={u.id} id={u.id} name={u.name} src={u.avatarUrl} sub={s ? s.text : 'Sin ubicación reciente'} />)}</ul>
        </>
      )}
      {(!compact || value.length >= MAX_INVITES) && <p className="text-caption text-muted">{compact ? `Máximo ${MAX_INVITES}.` : 'Ellos deciden si aceptan.'}{!compact && value.length >= MAX_INVITES ? ` Máximo ${MAX_INVITES}.` : ''}</p>}
    </fieldset>
  )
}
