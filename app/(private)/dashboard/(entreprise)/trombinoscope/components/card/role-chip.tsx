import { BriefcaseIcon, CrownIcon } from "lucide-react"

import { TEAM_MEMBER } from "@/constants/team-member"
import { DEFAULT_ROLES } from "@/core/roles"
import type { TeamMember } from "@/features/employees/dto/schema"
import { cn } from "@/lib/utils"

// Le grade en pastille de verre, en haut à gauche. Les rôles d'en haut (Admin, Patron : rang 0 ou 1)
// sont dorés pleins, avec une couronne (même règle que la liste des employés) ; les autres portent
// une mallette.
export function RoleChip({ role }: { role: TeamMember["role"] }) {
  const isTop = role !== null && role.level <= DEFAULT_ROLES.patron.level
  const Icon = isTop ? CrownIcon : BriefcaseIcon
  return (
    <span
      className={cn(
        "dark inline-flex max-w-full items-center gap-[5px] rounded-full border px-[9px] py-1 text-[11px] leading-none",
        isTop
          ? "border-transparent bg-primary font-bold text-primary-foreground"
          : "border-foreground/16 bg-background/65 font-semibold text-foreground backdrop-blur-lux-sm"
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn("size-[11px] shrink-0", !isTop && "text-gold")}
      />
      <span className="truncate">{role?.name ?? TEAM_MEMBER.card.noRole}</span>
    </span>
  )
}
