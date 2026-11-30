import { useId, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Camera, ChevronRight, Loader2, Pencil, Trash2 } from 'lucide-react'
import { Avatar, Button, Field, IconButton, ModalSheet, PasswordChecklist, PasswordField, Notice, useToast } from '@/design'
import { IMAGE_TYPES, processImage, validateImage, type ImageKind } from '@/lib/image'
import { useActions, useApp } from '@/app/store'
import { api } from '@/api/client'
import { PasswordChangeInput, ProfileBioInput, ProfileNameInput, UsernameInput } from '@/api/schemas'
import { cn } from '@/lib/cn'

type Editing = 'name' | 'username' | 'bio' | 'password' | null

/**
 * `/perfil/editar`: es la MISMA pantalla que tu perfil (portada, foto, nombre, usuario y descripción), pero tocando
 * cada cosa se cambia: la portada y la foto abren tu galería; el nombre, el usuario y la descripción, un panel con un solo campo.
 * Debajo, la cuenta: contraseña y eliminar. En escritorio el panel entra por la derecha. Endpoints [PROPUESTA] (ver docs/especificacion.md §7).
 */
export function EditProfileScreen() {
  const { state } = useApp()
  const { setProfileImage } = useActions()
  const nav = useNavigate()
  const me = state.users.me!
  const [editing, setEditing] = useState<Editing>(null)
  const close = () => setEditing(null)
  const TITLES: Record<Exclude<Editing, null>, string> = { name: 'Tu nombre', username: 'Nombre de usuario', bio: 'Descripción', password: 'Contraseña' }

  return (
    <div className="flex flex-col gap-3.5 px-[22px] pt-8 pb-10 lg:mx-auto lg:grid lg:w-full lg:max-w-[1040px] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start lg:gap-x-12 lg:gap-y-6 lg:p-0">
      <h1 className="sr-only">Editar perfil</h1>

      {/* Igual que tu perfil: portada grande y la foto montada sobre su borde inferior; aquí se tocan para cambiarlas. */}
      <div className="relative -mx-[22px] -mt-8 lg:mx-0 lg:mt-0 lg:col-span-2">
        <PickImage kind="cover" label="Portada" value={me.coverUrl} upload={(b) => api.profile.uploadMedia('cover', b)} onChange={(u) => setProfileImage('cover', u)} onRemove={() => setProfileImage('cover', null)}
          className="h-36 w-full overflow-hidden border-b border-line bg-primary-soft lg:h-60 lg:border">
          {me.coverUrl && <img src={me.coverUrl} alt="" className="size-full object-cover" />}
        </PickImage>
        <div className="absolute top-3 left-[22px] lg:top-5 lg:left-5">
          <IconButton label="Volver al perfil" onClick={() => nav('/perfil')}><ArrowLeft aria-hidden="true" size={20} strokeWidth={2.4} /></IconButton>
        </div>
        <div className="absolute -bottom-12 left-[22px] lg:-bottom-14 lg:left-8">
          <PickImage kind="avatar" label="Foto de perfil" value={me.avatarUrl} upload={(b) => api.profile.uploadMedia('avatar', b)} onChange={(u) => setProfileImage('avatar', u)} onRemove={() => setProfileImage('avatar', null)} className="rounded-full">
            <Avatar userId={me.id} name={me.name} size={96} self src={me.avatarUrl} className="[&>span]:border-4 [&>span]:border-bg [&>span]:shadow-md lg:[&>span]:size-28 lg:[&>span]:text-[36px] lg:[&>span]:border-[5px]" />
          </PickImage>
        </div>
      </div>

      {/* Nombre, usuario y descripción: cada uno se toca para editarlo. */}
      <header className="flex flex-col items-start gap-1 pt-12 pl-4 lg:col-span-2 lg:pt-[60px] lg:pl-8">
        <TapText label="Editar nombre" onClick={() => setEditing('name')} className="text-[26px] leading-tight font-extrabold tracking-[-0.6px] lg:text-[34px] lg:tracking-[-0.9px]">{me.name}</TapText>
        <TapText label="Editar usuario" onClick={() => setEditing('username')} className="text-[15px] font-semibold text-muted lg:text-base">{me.handle}</TapText>
        <TapText label="Editar descripción" onClick={() => setEditing('bio')} className={cn('max-w-[48ch] text-sm leading-relaxed lg:text-[15px]', me.bio ? 'text-text' : 'font-semibold text-primary')}>{me.bio || 'Agrega una descripción'}</TapText>
        <p className="pt-1 text-caption font-medium text-muted">Toca la portada, tu foto o tus datos para cambiarlos.</p>
      </header>

      <section aria-label="Tu cuenta" className="flex flex-col gap-2 lg:col-span-2 lg:max-w-[520px]">
        <h2 className="text-h3 font-extrabold">Tu cuenta</h2>
        <ul className="overflow-hidden rounded-lg border border-line bg-surface">
          <DataRow label="Contraseña" value="••••••••" onClick={() => setEditing('password')} />
        </ul>
      </section>

      <div className="lg:col-span-2 lg:max-w-[520px]"><DeleteAccount /></div>

      <ModalSheet open={editing !== null} title={editing ? TITLES[editing] : ''} onClose={close} variant="drawer">
        {editing === 'name' && <NameForm onDone={close} />}
        {editing === 'username' && <UsernameForm onDone={close} />}
        {editing === 'bio' && <BioForm onDone={close} />}
        {editing === 'password' && <PasswordForm onDone={close} />}
      </ModalSheet>
    </div>
  )
}

/** Texto de tu perfil que se toca para editarlo (≥ 44 px de alto) con un lápiz que lo avisa. */
function TapText({ label, onClick, className, children }: { label: string; onClick: () => void; className?: string; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="group flex min-h-11 max-w-full items-center gap-2 text-left">
      <span className={cn('min-w-0', className)}>{children}</span>
      <Pencil aria-hidden="true" size={15} className="shrink-0 text-muted" />
    </button>
  )
}

/**
 * Una imagen de tu perfil que se toca para cambiarla (portada o foto). Valida, recorta y quita los datos ocultos antes de
 * subirla (ver `lib/image.ts`). Con imagen puesta, aparece "Quitar".
 */
function PickImage({ kind, label, value, upload, onChange, onRemove, className, children }: {
  kind: ImageKind; label: string; value?: string; upload: (b: Blob) => Promise<string>; onChange: (url: string) => void; onRemove: () => void; className?: string; children: ReactNode
}) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const invalid = validateImage(file)
    if (invalid) { setError(invalid); return }
    setError(null); setBusy(true)
    try { onChange(await upload(await processImage(file, kind))) }
    catch (err) { setError(err instanceof Error && err.message === 'decode' ? 'No pudimos leer esa imagen. Prueba con otra.' : 'No se pudo subir. Intenta de nuevo.') }
    finally { setBusy(false) }
  }

  return (
    <div className="relative" aria-busy={busy || undefined}>
      <button type="button" disabled={busy} aria-label={`${value ? 'Cambiar' : 'Subir'} ${label.toLowerCase()}`} onClick={() => input.current?.click()} className={cn('relative block disabled:opacity-60', className)}>
        {children}
        <span aria-hidden="true" className={cn('absolute flex items-center justify-center rounded-full border border-line bg-surface text-ink shadow-md', kind === 'cover' ? 'right-3 bottom-3 size-11' : 'right-0 bottom-0 size-9')}>
          {busy ? <Loader2 size={18} className="animate-spin motion-reduce:animate-none" /> : <Camera size={kind === 'cover' ? 20 : 17} />}
        </span>
      </button>
      {value && !busy && (
        <button type="button" aria-label={`Quitar ${label.toLowerCase()}`} onClick={() => { setError(null); onRemove() }} className={cn('absolute flex size-11 items-center justify-center rounded-full border border-line bg-surface text-ink shadow-md', kind === 'cover' ? 'top-3 right-3' : '-top-1 -right-3')}>
          <Trash2 aria-hidden="true" size={18} />
        </button>
      )}
      <input ref={input} type="file" data-kind={kind} accept={IMAGE_TYPES.join(',')} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={pick} />
      {error && <p role="alert" className="absolute top-full left-0 z-10 mt-1 w-max max-w-[260px] rounded-md bg-surface px-2.5 py-1.5 text-caption font-semibold text-danger shadow-md">{error}</p>}
    </div>
  )
}

/** Una fila de la lista de la cuenta: qué es, cómo está ahora y una flecha que invita a tocarla (≥ 44 px). */
function DataRow({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  return (
    <li>
      <button type="button" aria-label={`Editar ${label.toLowerCase()}`} onClick={onClick} className="flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-caption font-semibold text-muted">{label}</span>
          <span className="truncate text-[15px] font-bold">{value}</span>
        </span>
        <ChevronRight aria-hidden="true" size={18} className="shrink-0 text-muted" />
      </button>
    </li>
  )
}

function NameForm({ onDone }: { onDone: () => void }) {
  const { state } = useApp()
  const { updateName } = useActions()
  const toast = useToast()
  const current = state.users.me!.name
  const [name, setName] = useState(current)
  const [error, setError] = useState<string>()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const r = ProfileNameInput.safeParse({ name })
    if (!r.success) { setError(r.error.issues[0]?.message); return }
    setError(undefined)
    if (!await updateName(r.data.name)) return
    setName(r.data.name)
    toast('Nombre actualizado')
    onDone()
  }

  return (
    <>
      <form noValidate onSubmit={submit} className="flex flex-col gap-3">
        <Field label="Nombre" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={error} hint="Así te ven tus amigos." maxLength={60} />
        <Button type="submit" variant="dark" full disabled={name.trim() === current}>Guardar nombre</Button>
      </form>
  </>
  )
}

function UsernameForm({ onDone }: { onDone: () => void }) {
  const { state } = useApp()
  const { updateHandle } = useActions()
  const toast = useToast()
  const current = state.users.me!.handle.replace('@', '')
  const [value, setValue] = useState(current)
  const [error, setError] = useState<string>()
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const r = UsernameInput.safeParse({ username: value })
    if (!r.success) { setError(r.error.issues[0]?.message); return }
    setError(undefined)
    if (r.data.username === current) return
    setLoading(true)
    try {
      const others = Object.values(state.users).filter((u) => u.id !== 'me').map((u) => u.handle)
      if (!(await api.profile.isUsernameAvailable(r.data.username, others))) { setError('Ese nombre de usuario ya está en uso.'); return }
      if (!await updateHandle(r.data.username)) return
      setValue(r.data.username)
      toast('Usuario actualizado')
      onDone()
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <form noValidate onSubmit={submit} className="flex flex-col gap-3">
        <Field
          label="Usuario" icon={<span className="text-base font-bold">@</span>} value={value} onChange={(e) => setValue(e.target.value)} error={error}
          hint="Así te encuentran tus amigos. Letras minúsculas, números, punto y guion bajo." maxLength={20} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off"
        />
        <Button type="submit" variant="dark" full loading={loading} disabled={value.trim().toLowerCase() === current}>Guardar usuario</Button>
      </form>
  </>
  )
}

const BIO_MAX = 160

function BioForm({ onDone }: { onDone: () => void }) {
  const { state } = useApp()
  const { updateBio } = useActions()
  const toast = useToast()
  const current = state.users.me!.bio ?? ''
  const [bio, setBio] = useState(current)
  const [error, setError] = useState<string>()
  const id = useId()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const r = ProfileBioInput.safeParse({ bio })
    if (!r.success) { setError(r.error.issues[0]?.message); return }
    setError(undefined)
    if (!await updateBio(r.data.bio)) return
    setBio(r.data.bio)
    toast(r.data.bio ? 'Descripción actualizada' : 'Descripción quitada')
    onDone()
  }

  return (
    <>
      <form noValidate onSubmit={submit} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={id} className="text-meta font-bold">Cuéntale a tu banda quién eres</label>
          <textarea
            id={id} value={bio} onChange={(e) => setBio(e.target.value)} rows={3} placeholder="Ej. Corro en las mañanas y tomo café en las tardes."
            aria-invalid={error ? true : undefined} aria-describedby={`${id}-count`}
            className={cn('w-full resize-none rounded-md border bg-surface px-4 py-3 text-base text-ink', error ? 'border-danger' : 'border-line-input')}
          />
          <span id={`${id}-count`} role={error ? 'alert' : undefined} className={cn('text-caption font-medium', error || bio.length > BIO_MAX ? 'text-danger' : 'text-muted')}>
            {error ?? `${bio.length}/${BIO_MAX} caracteres`}
          </span>
        </div>
        <Button type="submit" variant="dark" full disabled={bio.trim() === current}>Guardar descripción</Button>
      </form>
  </>
  )
}

function PasswordForm({ onDone }: { onDone: () => void }) {
  const toast = useToast()
  const [v, setV] = useState({ current: '', next: '', confirm: '' })
  const [errors, setErrors] = useState<Partial<Record<keyof typeof v, string>>>({})
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => { setV((p) => ({ ...p, [k]: e.target.value })); setDone(false) }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setDone(false)
    const r = PasswordChangeInput.safeParse(v)
    if (!r.success) {
      const next: typeof errors = {}
      for (const i of r.error.issues) { const k = i.path[0] as keyof typeof v; next[k] ??= i.message }
      setErrors(next)
      return
    }
    setErrors({})
    setLoading(true)
    try {
      await api.profile.changePassword({ current: r.data.current, next: r.data.next })
      setV({ current: '', next: '', confirm: '' })
      setDone(true)
      toast('Contraseña actualizada')
      onDone()
    } catch (err) {
      setErrors({ current: err instanceof Error ? err.message : 'No pudimos cambiar tu contraseña. Intenta de nuevo.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <form noValidate onSubmit={submit} className="flex flex-col gap-3">
        <PasswordField label="Contraseña actual" autoComplete="current-password" value={v.current} onChange={set('current')} error={errors.current} />
        <PasswordField label="Contraseña nueva" autoComplete="new-password" value={v.next} onChange={set('next')} error={errors.next} aria-describedby="pw-rules" />
        <PasswordChecklist id="pw-rules" value={v.next} />
        <PasswordField label="Confirma la contraseña nueva" autoComplete="new-password" value={v.confirm} onChange={set('confirm')} error={errors.confirm} />
        {done && <Notice tone="safety" icon="shield" role="status">Listo, tu contraseña cambió.</Notice>}
        <Button type="submit" variant="dark" full loading={loading}>Cambiar contraseña</Button>
      </form>
  </>
  )
}

const CONFIRM_WORD = 'ELIMINAR'

/** Zona de peligro: eliminar la cuenta. Pide entender lo que pasa, escribir ELIMINAR y tu contraseña. Es irreversible. */
function DeleteAccount() {
  const { signOut } = useActions()
  const toast = useToast()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const [word, setWord] = useState('')
  const [understood, setUnderstood] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string>()
  const [loading, setLoading] = useState(false)
  const ready = understood && word.trim().toUpperCase() === CONFIRM_WORD && password.length > 0
  const close = () => { setOpen(false); setWord(''); setUnderstood(false); setPassword(''); setError(undefined) }

  const remove = async () => {
    setLoading(true); setError(undefined)
    try {
      await api.profile.deleteAccount(password)
      close()
      signOut()
      toast('Tu cuenta se eliminó')
      nav('/entrar')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos eliminar tu cuenta. Intenta de nuevo.')
    } finally { setLoading(false) }
  }

  return (
    <section aria-labelledby="sec-danger" className="flex flex-col gap-3 rounded-lg border border-danger/40 bg-accent-soft p-4">
      <h2 id="sec-danger" className="text-h3 font-extrabold text-danger">Eliminar cuenta</h2>
      <p className="text-sm leading-normal text-text">Borra tu cuenta y tus datos personales. No se puede deshacer.</p>
      <Button type="button" variant="secondary" className="self-start !text-danger" icon={<Trash2 aria-hidden="true" size={16} />} onClick={() => setOpen(true)}>Eliminar mi cuenta</Button>

      <ModalSheet open={open} title="¿Eliminar tu cuenta?" onClose={close}>
        <div className="flex flex-col gap-3.5">
          <ul className="flex flex-col gap-1.5 text-sm leading-normal text-text">
            <li>• Tu perfil, tus amistades, tu XP, tu nivel y tu historial se borran.</li>
            <li>• Los planes y eventos que organizas se cancelan, sin penalización para quienes iban.</li>
            <li>• Sales de los planes a los que ibas.</li>
            <li>• Tu correo y tu usuario quedan libres. <strong>No hay forma de recuperarlos.</strong></li>
          </ul>
          <label className="flex min-h-11 items-start gap-2.5 text-sm font-semibold">
            <input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-primary" />
            Entiendo que se borra todo y que no se puede deshacer.
          </label>
          <Field label={`Escribe ${CONFIRM_WORD} para confirmar`} value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
          <PasswordField label="Tu contraseña" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={error} />
          <div className="grid grid-cols-2 gap-2.5">
            <Button variant="secondary" onClick={close}>Cancelar</Button>
            <Button variant="dark" className="!bg-danger" disabled={!ready} loading={loading} onClick={remove}>Eliminar para siempre</Button>
          </div>
        </div>
      </ModalSheet>
    </section>
  )
}
