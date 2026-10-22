import { CheckIcon, CirclePauseIcon, CrownIcon } from "lucide-react"

import { EMPLOYEE } from "@/constants/employee"
import { DEFAULT_ROLES } from "@/core/roles"
import type { Employee } from "@/features/employees/dto/schema"
import { cn } from "@/lib/utils"
import { toFullName, toInitials } from "@/lib/full-name"

import { employeeTriggerId } from "../../hooks/use-employee-panel"

// Avatar (monogramme : l'adresse de la photo n'est pas encore servie par la liste), « Prénom Nom »
// et l'état du compte : coche verte « Compte actif », « Compte suspendu » en rouge doux, ou « Sans
// compte » en italique (donnée ancienne). Avec `onOpen`, l'ensemble est un bouton : il ouvre le
// panneau de détail de l'employé ; sans lui (vue mobile, où le panneau est désactivé), c'est du
// texte. Quand c'est l'employé affiché, la ligne porte `data-active` (`DataTable`,
// `activeRowId`) et l'avatar et le nom passent à l'or : en CSS, pour que la cellule ne dépende pas
// de l'employé affiché (ses colonnes ne se reconstruisent pas à chaque ouverture, la cellule reste
// montée et garde le focus).
export function EmployeeIdentityCell({
  employee,
  onOpen,
}: {
  employee: Employee
  onOpen?: (employeeId: string) => void
}) {
  const content = (
    <>
      <span
        aria-hidden="true"
        className="grid size-9 shrink-0 place-items-center rounded-full bg-lux-gold/16 text-[12.5px] font-semibold text-lux-gold group-data-[active=true]/row:ring-1 group-data-[active=true]/row:ring-lux-gold/40"
      >
        {toInitials(employee)}
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-[13px] font-semibold text-lux-cream group-data-[active=true]/row:text-lux-gold-soft">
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
    </>
  )

  if (!onOpen) {
    return <div className="flex min-w-0 items-center gap-3">{content}</div>
  }
  return (
    <button
      type="button"
      id={employeeTriggerId(employee.id)}
      aria-label={`${EMPLOYEE.detail.open} ${toFullName(employee)}`}
      onClick={() => onOpen(employee.id)}
      className="flex min-w-0 cursor-pointer items-center gap-3 rounded-lg text-left outline-none focus-visible:shadow-lux-focus"
    >
      {content}
    </button>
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
