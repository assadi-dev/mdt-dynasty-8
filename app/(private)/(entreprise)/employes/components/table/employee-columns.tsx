import { createDataTableColumnHelper } from "@/components/shared/DataTable/data-table-features"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"

import { formatEmployeeDate } from "../../services/employees.utils"
import { EmployeeIdentityCell, GradeBadge } from "./employee-cells"

const helper = createDataTableColumnHelper<Employee>()

const MONO = "font-mono text-[12px] tracking-wide text-lux-text-soft uppercase"

// Les colonnes de la maquette `I06FEl` (Employé, Grade, IBAN, Téléphone ; pas de Secteurs : ils ne
// sont pas exploités dans cette version), puis les dates : « Ajouté le » (tri par défaut, la plus
// récente d'abord) et « Modifié le », masquée par défaut. L'id d'une colonne triable est un champ de `EMPLOYEE_SORT_FIELDS` (« Employé »
// se trie par nom) ; les autres déclarent `enableSorting: false`. Constante de module : une
// référence stable pour TanStack Table.
export const EMPLOYEE_COLUMNS = helper.columns([
  helper.accessor("lastName", {
    header: EMPLOYEE.column.employee,
    meta: { label: EMPLOYEE.column.employee, cellClassName: "min-w-[215px]" },
    cell: ({ row }) => <EmployeeIdentityCell employee={row.original} />,
  }),
  helper.display({
    id: "grade",
    header: EMPLOYEE.column.grade,
    enableSorting: false,
    meta: { label: EMPLOYEE.column.grade },
    cell: ({ row }) => <GradeBadge role={row.original.account?.role ?? null} />,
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
