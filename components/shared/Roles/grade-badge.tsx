import { CrownIcon } from "lucide-react"

import { DEFAULT_ROLES } from "@/core/roles"
import { cn } from "@/lib/utils"

const PILL =
  "inline-flex max-w-full items-center gap-1 truncate rounded-full border px-2 py-[3px] text-[11px] leading-none font-semibold"

// Le grade d'un membre, c'est-à-dire le rôle de son compte (pages Employés et Comptes). Les rôles d'en
// haut (Admin, Patron : rang 1 ou 2) sont dorés, avec une couronne ; Employé, rôle par défaut lui aussi,
// n'en a pas. Sans rôle, `emptyLabel` en gris (« Sans grade »).
export function GradeBadge({
  role,
  emptyLabel,
}: {
  role: { name: string; level: number } | null
  emptyLabel: string
}) {
  if (!role)
    return <span className="text-[12px] text-lux-muted">{emptyLabel}</span>
  const isTop = role.level <= DEFAULT_ROLES.patron.level
  return (
    <span
      className={cn(
        PILL,
        isTop
          ? "border-transparent bg-lux-gold/16 text-lux-gold"
          : "border-lux-cream/12 text-lux-text-soft"
      )}
    >
      {isTop ? <CrownIcon aria-hidden="true" className="size-3" /> : null}
      {role.name}
    </span>
  )
}
