"use client"

import { Building2Icon, TagsIcon } from "lucide-react"

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PROPERTY_CLASSIFICATION } from "@/constants/property-classification"
import { cn } from "@/lib/utils"

import type { ClassificationView } from "../types/classification"

const TABS = {
  types: { label: PROPERTY_CLASSIFICATION.tabs.types, icon: Building2Icon },
  categories: {
    label: PROPERTY_CLASSIFICATION.tabs.categories,
    icon: TagsIcon,
  },
} as const satisfies Record<ClassificationView, unknown>

// Les onglets de la page, comme ceux de « Marges et taxes » (38 px) : « Types » et « Catégories », chacun avec
// son nombre. Seuls les onglets que les droits de lecture laissent voir (`available`) s'affichent. L'onglet
// vit dans l'URL (`useClassificationView`) ; le contenu n'est pas rendu par `TabsContent` (les deux tableaux
// n'ont pas le même état), seuls les onglets sont ici.
export function ClassificationTabs({
  view,
  available,
  counts,
  onChange,
}: {
  view: ClassificationView
  available: readonly ClassificationView[]
  // Le nombre de lignes de chaque onglet ; absent tant qu'il charge.
  counts: Partial<Record<ClassificationView, number>>
  onChange: (view: ClassificationView) => void
}) {
  return (
    <Tabs
      value={view}
      onValueChange={(next) => onChange(next as ClassificationView)}
      className="max-sm:w-full"
    >
      <TabsList
        aria-label={PROPERTY_CLASSIFICATION.tabs.label}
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
