import { and, asc, count, desc, eq, inArray, isNull, sql } from "drizzle-orm"

import { toPageCount } from "@/core/params"
import { db } from "@/db"
import {
  employeeSectors,
  employeeSuspensions,
  employees,
  medias,
  roles,
  user,
} from "@/db/schemas"
import type { MediasSqlInfer, RolesSqlInfer, UserSqlInfer } from "@/db/schemas"
import type { EmployeesSqlInfer } from "@/db/schemas"
import type { CollectionConfig } from "@/features/paginations/entities/services"
import { PaginationsServicesImpl } from "@/features/paginations/services"

import type { ListEmployeesQuery } from "../dto/schema"
import type {
  EmployeeRow,
  IEmployeesReadRepository,
} from "../entities/repository"

// Les fiches supprimées (suppression douce) ne sont jamais renvoyées.
const notDeleted = isNull(employees.deletedAt)

// Un compte suspendu : bloqué, sans fin de blocage ou avec une fin pas encore atteinte (un blocage
// échu est levé à la connexion suivante, il ne compte plus). Même règle que
// `isSuspended` (`services.ts`), écrite en SQL pour filtrer.
const suspended = sql`(${user.banned} and (${user.banExpires} is null or ${user.banExpires} > now()))`

// Ce que la liste déclare une fois pour la brique `paginations` : tri, départage, recherche et
// condition de chaque filtre. Les filtres « grade » et « statut » lisent la table `user`
// (jointe) ; « secteur » passe par `employee_sectors`.
const EMPLOYEES_COLLECTION = {
  sortable: {
    lastName: employees.lastName,
    firstName: employees.firstName,
    createdAt: employees.createdAt,
    updatedAt: employees.updatedAt,
  },
  tieBreaker: employees.id,
  searchable: [
    employees.firstName,
    employees.lastName,
    employees.phone,
    employees.iban,
  ],
  filters: {
    // « Actifs » : tout ce qui n'est pas suspendu. Une fiche sans compte (donnée ancienne) n'a
    // pas de ligne `user` : `isNull(user.id)` la compte, sans quoi `not(NULL)` l'écarterait.
    status: (value) =>
      value === "suspended"
        ? suspended
        : sql`(${user.id} is null or not ${suspended})`,
    roleIds: (values) => inArray(user.roleId, values),
    sector: (value) =>
      inArray(
        employees.id,
        db
          .select({ id: employeeSectors.employeeId })
          .from(employeeSectors)
          .where(eq(employeeSectors.sector, value))
      ),
  },
} satisfies CollectionConfig<ListEmployeesQuery>

// La fiche, son compte, le rôle de celui-ci et le fichier de la photo : un employé sans compte (ou un
// compte sans rôle, ou une fiche sans photo) revient avec `null` à la place. Un média supprimé en
// douce n'est pas la photo de personne.
function selectEmployees() {
  return db
    .select({ employee: employees, account: user, role: roles, media: medias })
    .from(employees)
    .leftJoin(user, eq(employees.userId, user.id))
    .leftJoin(roles, eq(user.roleId, roles.id))
    .leftJoin(
      medias,
      and(eq(employees.photoId, medias.id), isNull(medias.deletedAt))
    )
}

function rowFactory(raw: {
  employee: EmployeesSqlInfer
  account: UserSqlInfer | null
  role: RolesSqlInfer | null
  media: MediasSqlInfer | null
}): EmployeeRow {
  const { employee, account, role, media } = raw
  return {
    employee,
    photoKey: media?.key ?? null,
    account: account && {
      id: account.id,
      email: account.email,
      banned: account.banned,
      banExpires: account.banExpires,
      role: role && {
        id: role.id,
        name: role.name,
        level: role.level,
        kind: role.kind,
      },
    },
  }
}

export const EmployeesReadRepositoriesImpl: IEmployeesReadRepository = {
  async findByUserId(userId) {
    const [row] = await db
      .select()
      .from(employees)
      .where(and(eq(employees.userId, userId), notDeleted))
      .limit(1)
    return row ?? null
  },

  async findSectors(employeeId) {
    const rows = await db
      .select({ sector: employeeSectors.sector })
      .from(employeeSectors)
      .where(eq(employeeSectors.employeeId, employeeId))
      .orderBy(asc(employeeSectors.sector))
    return rows.map((row) => row.sector)
  },

  async findById(id) {
    const [row] = await selectEmployees()
      .where(and(eq(employees.id, id), notDeleted))
      .limit(1)
    return row ? rowFactory(row) : null
  },

  async findPage(query) {
    const { where, orderBy, limit, offset } = PaginationsServicesImpl.toClauses(
      query,
      EMPLOYEES_COLLECTION
    )
    const scope = and(notDeleted, where)
    const [rows, [{ total }]] = await Promise.all([
      selectEmployees()
        .where(scope)
        .orderBy(...orderBy)
        .limit(limit)
        .offset(offset),
      // Le total passe par les mêmes jointures : un filtre de grade lit `user`.
      db
        .select({ total: count() })
        .from(employees)
        .leftJoin(user, eq(employees.userId, user.id))
        .where(scope),
    ])
    return {
      rows: rows.map(rowFactory),
      total,
      totalPage: toPageCount(total, query.pageSize),
    }
  },

  async findSectorsByEmployeeIds(ids) {
    if (ids.length === 0) return {}
    const rows = await db
      .select({
        employeeId: employeeSectors.employeeId,
        sector: employeeSectors.sector,
      })
      .from(employeeSectors)
      .where(inArray(employeeSectors.employeeId, ids))
      .orderBy(asc(employeeSectors.sector))
    const byEmployee: Record<string, string[]> = {}
    for (const { employeeId, sector } of rows) {
      ;(byEmployee[employeeId] ??= []).push(sector)
    }
    return byEmployee
  },

  async countAccountsByRoleId(roleId) {
    const [row] = await db
      .select({ value: count() })
      .from(user)
      .where(eq(user.roleId, roleId))
    return row?.value ?? 0
  },

  async existsAccountByEmail(email) {
    const [row] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, email))
      .limit(1)
    return row !== undefined
  },

  // `id` départage deux suspensions qui débutent à la même milliseconde.
  async findSuspensionsByEmployeeId(employeeId) {
    return db
      .select()
      .from(employeeSuspensions)
      .where(eq(employeeSuspensions.employeeId, employeeId))
      .orderBy(
        desc(employeeSuspensions.startedAt),
        desc(employeeSuspensions.id)
      )
  },
}
