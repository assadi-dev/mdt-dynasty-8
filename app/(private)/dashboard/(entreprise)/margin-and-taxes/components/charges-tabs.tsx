"use client"

import { MapPinIcon, PercentIcon, ReceiptIcon } from "lucide-react"

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CHARGES } from "@/constants/charges"
import { cn } from "@/lib/utils"

import type { ChargesView } from "../types/charges"

const TABS = {
  margins: { label: CHARGES.tabs.margins, icon: PercentIcon },
  taxes: { label: CHARGES.tabs.taxes, icon: ReceiptIcon },
  zones: { label: CHARGES.tabs.zones, icon: MapPinIcon },
} as const satisfies Record<ChargesView, unknown>

// Les onglets de la page (maquette `s1MplV`, 38 px) : « Marges », « Taxes » et « Secteurs », chacun avec son nombre.
// Seuls les onglets que les droits de lecture laissent voir (`available`) s'affichent. En vue mobile
// ils prennent toute la largeur, au-dessus de la recherche. L'onglet vit dans l'URL
// (`useChargesView`) ; le contenu n'est pas rendu par `TabsContent` (les deux tableaux n'ont pas le
// même état), seuls les onglets sont ici.
export function ChargesTabs({
  view,
  available,
  counts,
  onChange,
}: {
  view: ChargesView
  available: readonly ChargesView[]
  // Le nombre de lignes de chaque onglet ; absent tant qu'il charge.
  counts: Partial<Record<ChargesView, number>>
  onChange: (view: ChargesView) => void
}) {
  return (
    <Tabs
      value={view}
      onValueChange={(next) => onChange(next as ChargesView)}
      className="max-sm:w-full"
    >
      <TabsList
        aria-label={CHARGES.tabs.label}
        className="h-[38px] gap-0.5 rounded-[10px] border border-foreground/12 bg-transparent p-[3px] group-data-horizontal/tabs:h-[38px] max-sm:w-full"
      >
        {available.map((id) => {
          const { label, icon: Icon } = TABS[id]
          const count = counts[id]
          return (
            <TabsTrigger
              key={id}
              value={id}
              className={cn(
                "h-full flex-1 gap-2 rounded-[7px] px-3 text-xs font-medium text-muted-foreground sm:flex-none",
                "hover:text-foreground data-active:bg-foreground/8 data-active:font-semibold data-active:text-foreground dark:data-active:border-transparent dark:data-active:bg-foreground/8 dark:data-active:text-foreground"
              )}
            >
              <Icon aria-hidden="true" className="size-[13px]" />
              {label}
              {count !== undefined ? (
                <span
                  className={cn(
                    "text-[10.5px] font-bold tabular-nums",
                    view === id ? "text-gold" : "text-muted-foreground/60"
                  )}
                >
                  {count}
                </span>
              ) : null}
            </TabsTrigger>
          )
        })}
      </TabsList>
    </Tabs>
  )
}
