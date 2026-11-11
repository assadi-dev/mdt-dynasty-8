import { CheckIcon, CirclePauseIcon } from "lucide-react"

import { PersonAvatar } from "@/components/shared/Avatars/person-avatar"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"
import { toFullName, toInitials } from "@/lib/full-name"

import { employeeTriggerId } from "../../hooks/use-employee-panel"
import { formatEmployeeZones } from "../../services/employees.utils"

// L'affectation : les noms des zones, « Nord, Sud », tronqués s'ils sont trop longs (le nom complet est en
// info-bulle) ; « Non affecté » en italique, atténué, quand l'employé n'a aucune zone.
export function EmployeeZonesCell({ employee }: { employee: Employee }) {
  const names = formatEmployeeZones(employee.zones)
  if (!names) {
    return <span className="text-lux-muted italic">{EMPLOYEE.noZone}</span>
  }
  return (
    <span title={names} className="block max-w-[200px] truncate">
      {names}
    </span>
  )
}

// Avatar (la photo de la fiche quand il y en a une, le monogramme sinon : `PersonAvatar`), « Prénom Nom »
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
      <PersonAvatar
        src={employee.photoUrl}
        initials={toInitials(employee)}
        className="group-data-[active=true]/row:ring-1 group-data-[active=true]/row:ring-lux-gold/40"
      />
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
