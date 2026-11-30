import { useState } from 'react'
import { Check, MapPin } from 'lucide-react'
import { Button, Field } from '@/design'
import { MapPickerSheet } from './MapPickerSheet'
import type { PlanPlace } from '@/api/schemas'
import { useApp } from '@/app/store'
import { formatApproxDistance } from '@/lib/format'
import { distanceM } from '@/lib/geo'

/** Lo que eligió la persona. El lugar es OBLIGATORIO: nombre + punto exacto marcado en el mapa. */
export interface PlaceValue { name: string; center?: PlanPlace['center']; address?: string; placeId?: string }

/**
 * ¿Dónde es? Escribes cómo le dices al lugar y marcas el pin en el mapa. Ese punto es el lugar EXACTO del plan para todos
 * (no es tu ubicación). Por ahora no hay buscador de lugares (Amazon Location queda para después): solo el mapa.
 */
export function PlacePicker({
  label, value, onChange, placeholder, hint, error,
}: { label: string; value: PlaceValue; onChange: (v: PlaceValue) => void; placeholder?: string; hint?: string; error?: string }) {
  const { state } = useApp()
  const [mapOpen, setMapOpen] = useState(false)

  return (
    <div className="flex flex-col gap-2">
      <Field
        label={label} icon={<MapPin aria-hidden="true" size={18} />} placeholder={placeholder} value={value.name}
        onChange={(e) => onChange({ name: e.target.value, center: value.center })}
        hint={hint} error={error} autoComplete="off"
      />
      <Button variant="secondary" className="self-start !h-11 rounded-md px-3.5 text-sm" icon={<MapPin aria-hidden="true" size={16} />} onClick={() => setMapOpen(true)}>
        {value.center ? 'Cambiar en el mapa' : 'Elegir en el mapa'}
      </Button>
      <MapPickerSheet open={mapOpen} initial={value.center} onClose={() => setMapOpen(false)} onPick={(center) => onChange({ name: value.name, center })} />
      {value.center && (
        <p role="status" className="flex items-center gap-2 rounded-md bg-cat-musica px-3 py-2 text-caption font-bold text-ink">
          <Check aria-hidden="true" size={16} strokeWidth={3} />
          Lugar exacto marcado en el mapa, a {formatApproxDistance(distanceM(state.location.center, value.center))}
        </p>
      )}
    </div>
  )
}
