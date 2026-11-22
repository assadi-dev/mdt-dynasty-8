import { Building2Icon } from "lucide-react"

import type { PropertyType } from "@/features/property-types/dto/schema"

// Le médaillon du type (icône or) et son nom. Un type masqué du catalogue garde sa ligne mais son nom passe
// en sourdine (l'état est aussi écrit dans la colonne « Visibilité »).
export function PropertyTypeIdentityCell({ type }: { type: PropertyType }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden="true"
        className="grid size-[34px] shrink-0 place-items-center rounded-[9px] bg-primary/16"
      >
        <Building2Icon className="size-4 text-gold" />
      </span>
      <span
        className={
          type.isVisible
            ? "truncate text-[13px] font-semibold text-foreground"
            : "truncate text-[13px] font-semibold text-muted-foreground"
        }
      >
        {type.name}
      </span>
    </div>
  )
}
