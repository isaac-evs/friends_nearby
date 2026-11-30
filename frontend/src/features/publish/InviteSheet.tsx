import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import { Button, ModalSheet, useToast } from '@/design'
import { useActions, useApp } from '@/app/store'
import { InvitePicker } from './InvitePicker'

/**
 * Invitar amigos a un plan o evento que ya existe. No ofrece a quien ya va ni a quien ya tiene invitación; les llega a
 * Notificaciones y ellos deciden. Quien organiza siempre puede; en un plan abierto a invitados también quien ya va.
 */
export function InviteFriendsButton({ kind, targetId, title, goingIds, className, iconOnly }: { kind: 'plan' | 'evento'; targetId: string; title: string; goingIds: string[]; className?: string; /** Solo el icono (para barras de iconos, como la de arriba de un evento). */ iconOnly?: boolean }) {
  const { state } = useApp()
  const { invitePeople, inviteEventPeople } = useActions()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [ids, setIds] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const invited = state.invites.filter((i) => i.kind === kind && i.targetId === targetId).map((i) => i.toId)
  const exclude = [...goingIds, ...invited]

  const close = () => { setOpen(false); setIds([]) }
  const send = async () => {
    if (!ids.length || busy) return
    setBusy(true)
    const n = await (kind === 'plan' ? invitePeople : inviteEventPeople)(targetId, ids)
    setBusy(false)
    if (n === null) return // el error ya lo muestra la app
    toast(n === 1 ? 'Invitación enviada' : n > 1 ? `${n} invitaciones enviadas` : 'Ya tenían tu invitación')
    close()
  }

  return (
    <>
      {iconOnly
        ? <button type="button" className={className} onClick={() => setOpen(true)} aria-label={`Invitar amigos a "${title}"`}><UserPlus aria-hidden="true" size={20} /></button>
        : <Button variant="secondary" className={className ?? 'h-11 rounded-md px-3.5 text-sm'} icon={<UserPlus aria-hidden="true" size={18} />} onClick={() => setOpen(true)} aria-label={`Invitar amigos a "${title}"`}>Invitar amigos</Button>}
      <ModalSheet open={open} title="Invitar amigos" onClose={close}>
        <InvitePicker value={ids} onChange={setIds} exclude={exclude} compact />
        <Button full className="mt-4 h-12" disabled={!ids.length || busy} onClick={send}>{ids.length ? `Invitar${ids.length > 1 ? ` a ${ids.length}` : ''}` : 'Elige a quién invitar'}</Button>
      </ModalSheet>
    </>
  )
}
