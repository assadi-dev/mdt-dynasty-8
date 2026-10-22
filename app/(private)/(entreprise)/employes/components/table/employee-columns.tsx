import { createDataTableColumnHelper } from "@/components/shared/DataTable/data-table-features"
import { createActionsColumn } from "@/components/shared/DataTable/data-table-row-actions"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"
import { toFullName } from "@/lib/full-name"

import type { EmployeeRowActions } from "../../hooks/use-employee-row-actions"
import { formatEmployeeDate } from "../../services/employees.utils"
import type { EmployeeAbilities } from "../../types/employee"
import { ChangeEmployeePasswordAction } from "./change-employee-password-action"
import { DeleteEmployeeAction } from "./delete-employee-action"
import { EditEmployeeAction } from "./edit-employee-action"
import { EmployeeIdentityCell, GradeBadge } from "./employee-cells"
import { SuspendEmployeeAction } from "./suspend-employee-action"

const helper = createDataTableColumnHelper<Employee>()

type IdentityProps = {
  // Ouvre le panneau de détail de l'employé (référence stable : `useEmployeePanel`) ; absent en vue
  // mobile, où le panneau est désactivé : la cellule n'est alors pas un bouton.
  onOpen?: (employeeId: string) => void
}

const MONO = "font-mono text-[12px] tracking-wide text-lux-text-soft uppercase"

// Les colonnes de la maquette `I06FEl` (Employé, Grade, IBAN, Téléphone ; pas de Secteurs : ils ne
// sont pas exploités dans cette version), puis les dates : « Ajouté le » (tri par défaut, la plus
// récente d'abord) et « Modifié le », masquée par défaut. L'id d'une colonne triable est un champ de `EMPLOYEE_SORT_FIELDS` (« Employé »
// se trie par nom) ; les autres déclarent `enableSorting: false`. La cellule « Employé » ouvre le
// panneau de détail. Les colonnes se construisent une fois par page (`useMemo`) : une référence
// stable à TanStack Table, qui remonterait les cellules (et perdrait leur focus) à chaque nouvelle.
const baseColumns = ({ onOpen }: IdentityProps) =>
  helper.columns([
    helper.accessor("lastName", {
      header: EMPLOYEE.column.employee,
      meta: { label: EMPLOYEE.column.employee, cellClassName: "min-w-[215px]" },
      cell: ({ row }) => (
        <EmployeeIdentityCell employee={row.original} onOpen={onOpen} />
      ),
    }),
    helper.display({
      id: "grade",
      header: EMPLOYEE.column.grade,
      enableSorting: false,
      meta: { label: EMPLOYEE.column.grade },
      cell: ({ row }) => (
        <GradeBadge role={row.original.account?.role ?? null} />
      ),
    }),
    helper.accessor("iban", {
      header: EMPLOYEE.column.iban,
      enableSorting: false,
      meta: { label: EMPLOYEE.column.iban, cellClassName: MONO },
      cell: ({ getValue }) => getValue() || EMPLOYEE.noValue,
    }),
    helper.accessor("phone", {
      header: EMPLOYEE.column.phone,
      enableSorting: false,
      meta: {
        label: EMPLOYEE.column.phone,
        cellClassName: "tabular-nums text-lux-text-soft",
      },
      cell: ({ getValue }) => getValue() || EMPLOYEE.noValue,
    }),
    helper.accessor("createdAt", {
      header: EMPLOYEE.column.createdAt,
      meta: {
        label: EMPLOYEE.column.createdAt,
        cellClassName: "text-lux-text-soft",
      },
      cell: ({ getValue }) => formatEmployeeDate(getValue()),
    }),
    helper.accessor("updatedAt", {
      header: EMPLOYEE.column.updatedAt,
      meta: {
        label: EMPLOYEE.column.updatedAt,
        cellClassName: "text-lux-text-soft",
      },
      cell: ({ getValue }) => formatEmployeeDate(getValue()),
    }),
  ])

// Les colonnes de la page : celles du tableau, puis la colonne d'actions (un seul composant, le
// menu « ⋮ » de la ligne). Les actions, dans l'ordre : changer le mot de passe, modifier, supprimer,
// suspendre. Une action refusée par les droits est omise ; celles qui visent le compte (mot de
// passe, suspension) le sont aussi pour une fiche sans compte, et « Suspendre » pour un compte déjà
// suspendu. Sans aucun droit d'action, la colonne n'existe pas. Les droits ne changent pas en cours
// de page : à construire une fois (`useMemo`) pour garder une référence stable à TanStack Table.
export function createEmployeeColumns({
  abilities,
  actions,
  onOpen,
}: {
  abilities: EmployeeAbilities
  actions: EmployeeRowActions
} & IdentityProps) {
  const columns = baseColumns({ onOpen })
  const canAct =
    abilities.canChangePassword ||
    abilities.canUpdate ||
    abilities.canDelete ||
    abilities.canSuspend
  if (!canAct) return columns

  return [
    ...columns,
    createActionsColumn<Employee>({
      getLabel: toFullName,
      getActions: (employee) => [
        abilities.canChangePassword && employee.account && (
          <ChangeEmployeePasswordAction
            key="change-password"
            employee={employee}
            onRequest={actions.changePassword}
          />
        ),
        abilities.canUpdate && (
          <EditEmployeeAction
            key="edit"
            employee={employee}
            onRequest={actions.edit}
          />
        ),
        abilities.canDelete && (
          <DeleteEmployeeAction
            key="delete"
            employee={employee}
            onRequest={actions.remove}
          />
        ),
        abilities.canSuspend &&
          employee.account &&
          !employee.account.suspended && (
            <SuspendEmployeeAction
              key="suspend"
              employee={employee}
              onRequest={actions.suspend}
            />
          ),
      ],
    }),
  ]
}
