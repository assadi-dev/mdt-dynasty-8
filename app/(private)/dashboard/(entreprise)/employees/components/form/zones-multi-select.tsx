"use client"

import { useId } from "react"

import { FieldLabel } from "@/components/shared/Inputs/field-label"
import { LUX_SELECT } from "@/components/shared/Inputs/lux-field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { EMPLOYEE } from "@/constants/employee"
import { cn } from "@/lib/utils"

import { useEmployeeZoneOptions } from "../../hooks/use-employee-zone-options"

// Le choix des secteurs d'un ou plusieurs employés, en **menu déroulant à choix multiple** : chaque secteur (par ordre
// alphabétique) se coche, le menu reste ouvert pour en cocher plusieurs. Le bouton écrit l'invite sans choix, le secteur
// s'il n'y en a qu'un, le premier et « +n » sinon. `value` est la liste des secteurs cochés (vide : aucun). Les
// secteurs viennent de la même requête que le champ « Affectation » du formulaire d'un employé (cache partagé).
// Sans réseau sur la liste, le menu laisse place à un message d'erreur.
export function ZonesMultiSelect({
  value,
  onChange,
}: {
  value: string[]
  onChange: (value: string[]) => void
}) {
  const triggerId = useId()
  const zones = useEmployeeZoneOptions()
  const T = EMPLOYEE.assignZone

  if (zones.isError) {
    return (
      <p role="alert" className="text-sm text-lux-muted">
        {T.loadError}
      </p>
    )
  }

  const labels = new Map(zones.options.map((zone) => [zone.value, zone.label]))
  // Un secteur choisi qui n'est plus dans la liste (supprimé entre-temps) n'est pas affiché.
  const shown = value.filter((id) => labels.has(id))
  const display = zones.isPending
    ? T.loading
    : shown.length === 0
      ? T.placeholder
      : shown.length === 1
        ? labels.get(shown[0])
        : `${labels.get(shown[0])} +${shown.length - 1}`

  return (
    <div className="flex flex-col gap-2">
      <FieldLabel htmlFor={triggerId} className={LUX_SELECT.labelClassName}>
        {T.label}
      </FieldLabel>
      <Select
        multiple
        items={zones.options.map(({ value: id, label }) => ({
          value: id,
          label,
        }))}
        value={value}
        disabled={zones.isPending}
        onValueChange={(next: string[]) => onChange(next)}
      >
        <SelectTrigger
          id={triggerId}
          className={cn(
            "w-full",
            LUX_SELECT.triggerClassName,
            shown.length === 0 && "text-lux-text-dim"
          )}
        >
          <SelectValue>
            <span className="truncate">{display}</span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent
          alignItemWithTrigger={false}
          align="start"
          className={LUX_SELECT.contentClassName}
        >
          {zones.options.map((zone) => (
            <SelectItem key={zone.value} value={zone.value}>
              {zone.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {!zones.isPending && zones.options.length === 0 ? (
        <p className="text-xs text-lux-text-dim">{T.empty}</p>
      ) : null}
    </div>
  )
}
