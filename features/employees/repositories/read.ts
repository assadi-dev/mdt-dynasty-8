import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  inArray,
  isNull,
  not,
  notInArray,
  or,
  sql,
} from "drizzle-orm"

import { toPageCount } from "@/core/params"
import { db } from "@/db"
import {
  employeeSectors,
  employeeSuspensions,
  employeeZones,
  employees,
  medias,
  roles,
  session,
  user,
  zones,
} from "@/db/schemas"
import type { MediasSqlInfer, RolesSqlInfer, UserSqlInfer } from "@/db/schemas"
import type { EmployeesSqlInfer } from "@/db/schemas"
import { personNameSearch } from "@/db/utils/person-name"
import { activeSuspension } from "@/db/utils/suspensions"
import type { CollectionConfig } from "@/features/paginations/entities/services"
import { PaginationsServicesImpl } from "@/features/paginations/services"

import type {
  EmployeeZone,
  ListEmployeesQuery,
  ListTeamQuery,
} from "../dto/schema"
import type {
  EmployeeRow,
  IEmployeesReadRepository,
} from "../entities/repository"

// Les fiches supprimées (suppression douce) ne sont jamais renvoyées.
const notDeleted = isNull(employees.deletedAt)

// L'employé a une suspension en cours : une ligne de `employee_suspensions` sans fin, ou dont la fin
// n'est pas atteinte (`activeSuspension`, la même condition que le hook de session). Une
// sous-requête corrélée à la fiche, construite à chaque appel : « maintenant » ne se fige pas au
// chargement du module.
const suspended = () =>
  exists(
    db
      .select({ id: employeeSuspensions.id })
      .from(employeeSuspensions)
      .where(
        and(
          eq(employeeSuspensions.employeeId, employees.id),
          activeSuspension()
        )
      )
  )

// Ce que la liste déclare une fois pour la brique `paginations` : tri, départage, recherche et
// condition de chaque filtre. Le filtre « grade » lit la table `user` (jointe), « statut »
// `employee_suspensions`, « secteur » `employee_sectors` et « zone » `employee_zones`.
const EMPLOYEES_COLLECTION = {
  sortable: {
    lastName: employees.lastName,
    firstName: employees.firstName,
    createdAt: employees.createdAt,
    updatedAt: employees.updatedAt,
  },
  tieBreaker: employees.id,
  searchable: [personNameSearch(employees), employees.phone, employees.iban],
  filters: {
    // « Actifs » : tout ce qui n'est pas suspendu, une fiche sans compte comprise.
    status: (value) => (value === "suspended" ? suspended() : not(suspended())),
    roleIds: (values) => inArray(user.roleId, values),
    // Affecté à l'une des zones (plusieurs zones : l'une ou l'autre). Une zone supprimée en douce n'est plus une
    // affectation : elle ne compte pas, comme dans l'affectation affichée.
    zoneIds: (values) =>
      inArray(
        employees.id,
        db
          .select({ id: employeeZones.employeeId })
          .from(employeeZones)
          .innerJoin(zones, eq(zones.id, employeeZones.zoneId))
          .where(
            and(inArray(employeeZones.zoneId, values), isNull(zones.deletedAt))
          )
      ),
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

// Le trombinoscope : la recherche ne porte ni sur l'IBAN ni sur rien d'autre que ce que la carte
// affiche. Le tri est composé à la main dans `findTeamPage` (date de création, ou rang, nom, prénom, id) : `sortable` et
// `tieBreaker` ne servent ici qu'à satisfaire le contrat de la brique, qui n'en lit que `where`,
// `limit` et `offset`.
const TEAM_COLLECTION = {
  sortable: { createdAt: employees.createdAt, rank: roles.level },
  tieBreaker: employees.id,
  searchable: [personNameSearch(employees), employees.phone],
  filters: {},
} satisfies CollectionConfig<ListTeamQuery>

// Les fiches dont le compte a un rôle de l'un de ces types sont écartées (sous-requête sur `roles`, la
// même condition pour la page et pour le total, qui ne joint que `user`). Une fiche sans compte ou
// sans rôle reste. Aucun type : aucune condition.
function excludedRoles(kinds: RolesSqlInfer["kind"][]) {
  if (kinds.length === 0) return undefined
  return or(
    isNull(user.roleId),
    notInArray(
      user.roleId,
      db.select({ id: roles.id }).from(roles).where(inArray(roles.kind, kinds))
    )
  )
}

// La fiche, son compte, le rôle de celui-ci et le fichier de la photo : un employé sans compte (ou un
// compte sans rôle, ou une fiche sans photo) revient avec `null` à la place. Un média supprimé en
// douce n'est pas la photo de personne. `suspended` : une suspension est en cours.
function selectEmployees() {
  return db
    .select({
      employee: employees,
      account: user,
      role: roles,
      media: medias,
      suspended: sql<boolean>`${suspended()}`,
    })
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
  suspended: boolean
}): EmployeeRow {
  const { employee, account, role, media, suspended } = raw
  return {
    employee,
    photoKey: media?.key ?? null,
    account: account && {
      id: account.id,
      email: account.email,
      suspended,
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

  async findZones(employeeId) {
    // Jointure sur `zones` : une zone supprimée en douce n'est plus une affectation.
    return db
      .select({ id: zones.id, name: zones.name })
      .from(employeeZones)
      .innerJoin(zones, eq(zones.id, employeeZones.zoneId))
      .where(
        and(eq(employeeZones.employeeId, employeeId), isNull(zones.deletedAt))
      )
      .orderBy(asc(zones.name), asc(zones.id))
  },

  async findById(id) {
    const [row] = await selectEmployees()
      .where(and(eq(employees.id, id), notDeleted))
      .limit(1)
    return row ? rowFactory(row) : null
  },

  async findPage(query, { excludeRoleKinds = [] } = {}) {
    const { where, orderBy, limit, offset } = PaginationsServicesImpl.toClauses(
      query,
      EMPLOYEES_COLLECTION
    )
    const scope = and(notDeleted, excludedRoles(excludeRoleKinds), where)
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

  async findTeamPage(query) {
    const { where, limit, offset } = PaginationsServicesImpl.toClauses(
      query,
      TEAM_COLLECTION
    )
    const scope = and(notDeleted, where)
    // Par date de création (le défaut : la plus récente d'abord), l'id départage deux fiches créées au même instant.
    // Par rang : le plus petit est le plus haut (0 : l'Admin) ; une fiche sans grade (pas de compte, ou un compte sans
    // rôle) passe toujours après les autres, dans l'un ou l'autre sens ; puis le nom, le prénom et l'id. Dans les deux
    // cas l'ordre ne change pas d'une page à l'autre.
    const byRank =
      query.orderDirection === "asc"
        ? sql`${roles.level} asc nulls last`
        : sql`${roles.level} desc nulls last`
    const order =
      query.orderBy === "rank"
        ? [
            byRank,
            asc(employees.lastName),
            asc(employees.firstName),
            asc(employees.id),
          ]
        : [
            query.orderDirection === "asc"
              ? asc(employees.createdAt)
              : desc(employees.createdAt),
            asc(employees.id),
          ]
    const [rows, [{ total }]] = await Promise.all([
      selectEmployees()
        .where(scope)
        .orderBy(...order)
        .limit(limit)
        .offset(offset),
      // La recherche ne lit que la fiche : le total n'a pas besoin des jointures.
      db.select({ total: count() }).from(employees).where(scope),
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

  async findZonesByEmployeeIds(ids) {
    if (ids.length === 0) return {}
    const rows = await db
      .select({
        employeeId: employeeZones.employeeId,
        id: zones.id,
        name: zones.name,
      })
      .from(employeeZones)
      .innerJoin(zones, eq(zones.id, employeeZones.zoneId))
      .where(
        and(inArray(employeeZones.employeeId, ids), isNull(zones.deletedAt))
      )
      .orderBy(asc(zones.name), asc(zones.id))
    const byEmployee: Record<string, EmployeeZone[]> = {}
    for (const { employeeId, id, name } of rows) {
      ;(byEmployee[employeeId] ??= []).push({ id, name })
    }
    return byEmployee
  },

  // Un compte par ligne, même avec plusieurs sessions (plusieurs appareils) : `selectDistinct`.
  async findSignedInAccounts() {
    const rows = await db
      .selectDistinct({
        userId: user.id,
        role: { level: roles.level, kind: roles.kind },
        employee: {
          id: employees.id,
          firstName: employees.firstName,
          lastName: employees.lastName,
        },
      })
      .from(session)
      .innerJoin(user, eq(session.userId, user.id))
      .leftJoin(roles, eq(user.roleId, roles.id))
      .leftJoin(employees, eq(employees.userId, user.id))
    return rows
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
