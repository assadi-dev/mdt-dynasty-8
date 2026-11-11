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
import { MARGIN } from "@/constants/margin"
import { TRANSACTION_TYPE_NO_ZONE } from "@/features/transaction-types/dto/schema"
import { cn } from "@/lib/utils"

import { useZoneOptions } from "../../hooks/use-zone-options"

// La valeur du choix « Aucun secteur » : la même que celle du filtre « Sans secteur » de la liste (aucun
// identifiant de zone, un UUID, ne peut la prendre).
export const NO_ZONE_CHOICE = TRANSACTION_TYPE_NO_ZONE

// Le choix du secteur d'une ou plusieurs marges, en menu déroulant : chaque secteur (par ordre alphabétique),
// puis « Aucun secteur » pour en détacher les marges. `value` est le choix fait (`null` tant qu'aucun ne l'est :
// le menu affiche son invite), `currentValue` celui que la marge a déjà (une seule marge visée) : il est marqué
// « Actuel » et ne se choisit pas, il ne changerait rien. Les secteurs viennent de la même requête que le champ
// « Secteur » du formulaire d'une marge (cache partagé). Sans réseau sur la liste, le menu laisse place à un
// message d'erreur.
export function ZoneSelect({
  value,
  onChange,
  currentValue,
}: {
  value: string | null
  onChange: (value: string) => void
  currentValue?: string
}) {
  const triggerId = useId()
  const zones = useZoneOptions()

  if (zones.isError) {
    return (
      <p role="alert" className="text-sm text-lux-muted">
        {MARGIN.assignZone.loadError}
      </p>
    )
  }

  const items = [
    ...zones.options,
    { value: NO_ZONE_CHOICE, label: MARGIN.assignZone.none },
  ]

  return (
    <div className="flex flex-col gap-2">
      <FieldLabel htmlFor={triggerId} className={LUX_SELECT.labelClassName}>
        {MARGIN.assignZone.label}
      </FieldLabel>
      <Select
        items={items}
        value={value}
        disabled={zones.isPending}
        onValueChange={(next) => next && onChange(next)}
      >
        <SelectTrigger
          id={triggerId}
          className={cn("w-full", LUX_SELECT.triggerClassName)}
        >
          <SelectValue
            placeholder={
              zones.isPending
                ? MARGIN.assignZone.loading
                : MARGIN.assignZone.placeholder
            }
          />
        </SelectTrigger>
        <SelectContent
          alignItemWithTrigger={false}
          align="start"
          className={LUX_SELECT.contentClassName}
        >
          {items.map((item) => {
            const isCurrent = item.value === currentValue
            return (
              <SelectItem
                key={item.value}
                value={item.value}
                disabled={isCurrent}
              >
                {item.label}
                {isCurrent ? (
                  <span className="ml-auto rounded-full border border-lux-cream/20 px-2 py-0.5 text-[11px] font-medium text-lux-text-soft">
                    {MARGIN.assignZone.current}
                  </span>
                ) : null}
              </SelectItem>
            )
          })}
        </SelectContent>
      </Select>
      {value === NO_ZONE_CHOICE ? (
        <p className="text-xs text-lux-text-dim">
          {MARGIN.assignZone.noneHint}
        </p>
      ) : null}
      {zones.options.length === 0 && !zones.isPending ? (
        <p className="text-xs text-lux-text-dim">{MARGIN.assignZone.empty}</p>
      ) : null}
    </div>
  )
}
