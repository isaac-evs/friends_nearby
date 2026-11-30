import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { dateInputLabel, timeInputLabel } from '@/lib/format'

/** Input con label arriba. 16 px para evitar el zoom de iOS; alto 50, radio `md`, borde `line-input`. */
export function Field({
  label, hint, error, icon, trailing, className, 'aria-describedby': extraDescribedBy, ...rest
}: { label: string; hint?: string; error?: string; icon?: ReactNode; trailing?: ReactNode; className?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  // Fecha y hora: en pantallas táctiles el campo visible es una caja de tamaño fijo y el selector nativo va encima, invisible. Así el
  // ancho propio que Safari le da a esos inputs no puede romper el diseño, y al tocar se abre el selector del teléfono igual.
  const picker = rest.type === 'date' || rest.type === 'time'
  const shown = picker && typeof rest.value === 'string' && rest.value ? (rest.type === 'date' ? dateInputLabel(rest.value) : timeInputLabel(rest.value)) : ''
  const hintId = `${id}-hint`
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-meta font-bold">{label}</label>
      <span className="group relative block min-w-0">
        {icon && <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink">{icon}</span>}
        {picker && (
          <span aria-hidden="true" className={cn('pointer-events-none hidden h-[50px] items-center overflow-hidden rounded-md border bg-surface px-4 text-base whitespace-nowrap text-ink pointer-coarse:flex group-focus-within:border-primary group-focus-within:ring-2 group-focus-within:ring-primary/30', error ? 'border-danger' : 'border-line-input')}>
            {shown || <span className="text-placeholder">Elegir</span>}
          </span>
        )}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          {...rest}
          aria-describedby={[error || hint ? hintId : null, extraDescribedBy].filter(Boolean).join(' ') || undefined}
          className={cn(
            'h-[50px] w-full min-w-0 max-w-full rounded-md border bg-surface px-4 text-base text-ink',
            // Safari (iOS y Mac): los selectores de fecha y hora traen un ancho mínimo propio; `min-w-0` deja que encojan dentro de su columna.
            // En táctil queda encima del campo visible: mismo tamaño, sin verse, y recibe el toque.
            picker && '[&::-webkit-date-and-time-value]:min-w-0 [&::-webkit-date-and-time-value]:text-left pointer-coarse:absolute pointer-coarse:inset-0 pointer-coarse:h-full pointer-coarse:opacity-0',
            error ? 'border-danger' : 'border-line-input',
            !!icon && 'pl-10',
            !!trailing && 'pr-14',
          )}
        />
        {trailing && <span className="absolute top-1/2 right-1 -translate-y-1/2">{trailing}</span>}
      </span>
      {(error || hint) && (
        <span id={hintId} role={error ? 'alert' : undefined} className={cn('text-caption font-medium', error ? 'text-danger' : 'text-muted')}>
          {error ?? hint}
        </span>
      )}
    </div>
  )
}
