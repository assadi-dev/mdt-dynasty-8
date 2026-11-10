import { EMPLOYEE } from "@/constants/employee"
import { toFullName } from "@/lib/full-name"

import type { EmployeeAccountTarget } from "../../types/employee"

// Au-delà, la liste des noms se résume en « + N autres ».
const LISTED_NAMES = 5

// Les noms des employés visés par une fenêtre (suppression, affectation à un secteur) : cinq au plus, puis « + N autres ».
export function EmployeeNamesList({
  employees,
}: {
  employees: EmployeeAccountTarget[]
}) {
  const listed = employees.slice(0, LISTED_NAMES)
  const hidden = employees.length - listed.length

  return (
    <ul className="flex flex-col gap-1 rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm text-lux-text-soft">
      {listed.map((employee) => (
        <li key={employee.id}>{toFullName(employee)}</li>
      ))}
      {hidden > 0 ? (
        <li className="text-lux-text-dim">
          + {hidden} {EMPLOYEE.dialog.others}
        </li>
      ) : null}
    </ul>
  )
}
