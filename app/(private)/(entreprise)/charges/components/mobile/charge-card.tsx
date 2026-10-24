"use client"

import type { LucideIcon } from "lucide-react"

import { DataTableRowActions } from "@/components/shared/DataTable/data-table-row-actions"
import { cn } from "@/lib/utils"

import type { ChargeTone } from "../charge-tone"

// La carte d'une marge ou d'une taxe en vue mobile (maquette `ONIoK`) : le médaillon du sens, le nom et
// dessous sa pastille (ou la description d'une taxe), le pourcentage en grand, et le menu « ⋮ » (zone de
// 44 px). Toucher la carte la choisit pour le simulateur : elle se cerne d'or. Le menu est à côté du bouton de la
// carte, pas dedans : deux contrôles ne s'imbriquent pas.
export function ChargeCard({
  icon: Icon,
  tone,
  title,
  subtitle,
  value,
  active,
  onSelect,
  actions,
  actionsLabel,
}: {
  icon: LucideIcon
  tone: ChargeTone
  title: string
  // La pastille du sens, ou la description d'une taxe.
  subtitle: React.ReactNode
  // « − 20 % », « 7 % » : écrit, la couleur le renforce.
  value: string
  active: boolean
  onSelect: () => void
  actions: React.ReactNode[]
  actionsLabel: string
}) {
  return (
    <li
      data-active={active ? "true" : undefined}
      className={cn(
        "flex items-center rounded-[14px] border bg-lux-surface-1 pr-1 transition-colors",
        active ? "border-lux-gold/50 bg-lux-gold/8" : "border-lux-cream/12"
      )}
    >
      <button
        type="button"
        aria-pressed={active}
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-[14px] p-3.5 text-left outline-none focus-visible:shadow-lux-focus"
      >
        <span
          aria-hidden="true"
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-[11px]",
            tone.soft
          )}
        >
          <Icon className={cn("size-[19px]", tone.text)} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span
            className={cn(
              "truncate text-sm font-bold",
              active ? "text-lux-gold-soft" : "text-lux-cream"
            )}
          >
            {title}
          </span>
          {subtitle}
        </span>
        <span className={cn("text-xl font-bold tabular-nums", tone.text)}>
          {value}
        </span>
      </button>
      <DataTableRowActions
        label={actionsLabel}
        actions={actions}
        triggerClassName="size-11 rounded-xl"
      />
    </li>
  )
}
