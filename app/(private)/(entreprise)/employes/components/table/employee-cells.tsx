import { CheckIcon, CirclePauseIcon, CrownIcon } from "lucide-react"

import { EMPLOYEE } from "@/constants/employee"
import { DEFAULT_ROLES } from "@/core/roles"
import type { Employee } from "@/features/employees/dto/schema"
import { cn } from "@/lib/utils"

import { toFullName, toInitials } from "../../services/employees.utils"

// Avatar (monogramme : l'adresse de la photo n'est pas encore servie par la liste), « Nom Prénom »
// et l'état du compte : coche verte « Compte actif », « Compte suspendu » en rouge doux, ou « Sans
// compte » en italique (donnée ancienne).
export function EmployeeIdentityCell({ employee }: { employee: Employee }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden="true"
        className="grid size-9 shrink-0 place-items-center rounded-full bg-lux-gold/16 text-[12.5px] font-semibold text-lux-gold"
      >
        {toInitials(employee)}
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-[13px] font-semibold text-lux-cream">
          {toFullName(employee)}
        </span>
        {employee.account?.suspended ? (
          <span className="inline-flex items-center gap-1 text-[11px] text-lux-alert-soft">
            <CirclePauseIcon aria-hidden="true" className="size-3" />
            {EMPLOYEE.account.suspended}
          </span>
        ) : employee.account ? (
          <span className="inline-flex items-center gap-1 text-[11px] text-lux-text-soft">
            <CheckIcon aria-hidden="true" className="size-3 text-emerald-400" />
            {EMPLOYEE.account.active}
          </span>
        ) : (
          <span className="text-[11px] text-lux-muted italic">
            {EMPLOYEE.account.none}
          </span>
        )}
      </div>
    </div>
  )
}

const PILL =
  "inline-flex max-w-full items-center gap-1 truncate rounded-full border px-2 py-[3px] text-[11px] leading-none font-semibold"

// Le grade est le rôle du compte. Les rôles d'en haut (Admin, Patron : rang 1 ou 2) sont dorés, avec
// une couronne ; Employé, rôle par défaut lui aussi, n'en a pas.
export function GradeBadge({
  role,
}: {
  role: NonNullable<Employee["account"]>["role"]
}) {
  if (!role)
    return (
      <span className="text-[12px] text-lux-muted">{EMPLOYEE.noGrade}</span>
    )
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
