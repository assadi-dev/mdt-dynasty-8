import {
  and,
  count,
  eq,
  gte,
  inArray,
  like,
  lt,
  notExists,
  notInArray,
  sql,
  type AnyColumn,
  type SQL,
} from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"

import { dayStart } from "@/core/dates"
import { toPageCount } from "@/core/params"
import { db } from "@/db"
import {
  auditLogs,
  employees,
  medias,
  roles,
  user,
  type AuditDataJson,
} from "@/db/schemas"
import type { CollectionConfig } from "@/features/paginations/entities/services"
import { PaginationsServicesImpl } from "@/features/paginations/services"

import type { ListAuditLogsQuery } from "../dto/schema"
import {
  AUDIT_RESTORABLE_RESOURCES,
  normalizeSearchText,
} from "../entities/audit-catalog"
import type {
  AuditLogBaseRow,
  AuditLogRow,
  IAuditReadRepository,
} from "../entities/repository"

// Un texte sans casse ni accents, côté SQL : la même normalisation que `normalizeSearchText` (qui écrit `searchText` et lit la recherche).
// `normalize(…, NFD)` sépare les lettres de leurs accents, la classe `\u0300-\u036f` les retire. Sert au nom de l'auteur, qui n'est pas dans
// `searchText` (il peut changer ou être anonymisé : il se cherche par la jointure sur sa fiche).
const unaccented = (column: AnyColumn | SQL) =>
  sql`regexp_replace(normalize(lower(${column}), NFD), '[\\u0300-\\u036f]', '', 'g')`

// Les actions que comptent les indicateurs de « Mes activités » : ce que la personne a créé.
const CREATION_ACTIONS = [
  "transaction.created",
  "property.created",
  "client.created",
] as const

// La ligne qui suit une cible : n'importe quelle ligne plus récente de la même ressource et de la même cible. Une suppression n'est
// « à restaurer » que si rien ne l'a suivie (ni restauration, ni nouvelle ligne).
const later = alias(auditLogs, "later")
const followedByAnotherRow = db
  .select({ one: sql`1` })
  .from(later)
  .where(
    and(
      eq(later.resource, auditLogs.resource),
      eq(later.targetId, auditLogs.targetId),
      sql`${later.createdAt} > ${auditLogs.createdAt}`
    )
  )

// Une suppression d'une ressource restaurable, que rien n'a suivie.
const restorableCondition = and(
  like(auditLogs.action, "%.deleted"),
  inArray(auditLogs.resource, [...AUDIT_RESTORABLE_RESOURCES]),
  notExists(followedByAnotherRow)
) as SQL

// Ce que la liste déclare une fois pour la brique `paginations` : le tri (l'auteur se trie par nom, puis prénom), la recherche (la cible,
// ses références et l'appareil dans `searchText`, déjà normalisé ; le prénom et le nom de l'auteur, normalisés ici) et la condition de
// chaque filtre.
const AUDIT_COLLECTION = {
  sortable: {
    createdAt: auditLogs.createdAt,
    author: [employees.lastName, employees.firstName],
    action: auditLogs.action,
    category: auditLogs.category,
    targetLabel: auditLogs.targetLabel,
  },
  tieBreaker: auditLogs.id,
  searchable: [
    auditLogs.searchText,
    unaccented(employees.firstName),
    unaccented(employees.lastName),
  ],
  filters: {
    // La date de l'action : `from` à minuit, `to` jusqu'à la fin de son jour (le lendemain à minuit, exclu).
    from: (day) => gte(auditLogs.createdAt, dayStart(day)),
    to: (day) => lt(auditLogs.createdAt, dayStart(day, 1)),
    authorIds: (values) => inArray(auditLogs.authorId, values),
    categories: (values) => inArray(auditLogs.category, values),
    resources: (values) => inArray(auditLogs.resource, values),
    actions: (values) => inArray(auditLogs.action, values),
    targetId: (value) => eq(auditLogs.targetId, value),
    batchId: (value) => eq(auditLogs.batchId, value),
    // `restorable=false` ne filtre pas (« pas de filtre » : l'inverse n'a pas de sens pour la page).
    restorable: (value) => (value ? restorableCondition : sql`true`),
  },
} satisfies CollectionConfig<ListAuditLogsQuery>

// Les colonnes d'une ligne et la fiche de son auteur. Jointures gauches : une action sans employé (le seed, la reprise de la V1) n'a
// pas d'auteur, une fiche archivée ou un compte supprimé reste lisible (le grade est alors `null`).
const BASE_COLUMNS = {
  id: auditLogs.id,
  createdAt: auditLogs.createdAt,
  action: auditLogs.action,
  resource: auditLogs.resource,
  category: auditLogs.category,
  targetId: auditLogs.targetId,
  targetLabel: auditLogs.targetLabel,
  batchId: auditLogs.batchId,
  authorId: auditLogs.authorId,
  authorFirstName: employees.firstName,
  authorLastName: employees.lastName,
  authorPhotoKey: medias.key,
  authorRole: roles.name,
  restorable: sql<boolean>`(${restorableCondition})`.as("restorable"),
}

function selectAuditLogs<TSelection extends Record<string, unknown>>(
  columns: TSelection
) {
  return db
    .select(columns as never)
    .from(auditLogs)
    .leftJoin(employees, eq(auditLogs.authorId, employees.id))
    .leftJoin(user, eq(employees.userId, user.id))
    .leftJoin(roles, eq(user.roleId, roles.id))
    .leftJoin(medias, eq(employees.photoId, medias.id))
}

export const AuditReadRepositoriesImpl: IAuditReadRepository = {
  async findPage(query, { hiddenCategories = [] } = {}) {
    // `searchText` est normalisé à l'écriture : la saisie l'est aussi, ici, avant de la comparer.
    const clauses = PaginationsServicesImpl.toClauses(
      { ...query, search: normalizeSearchText(query.search) },
      AUDIT_COLLECTION
    )
    const { orderBy, limit, offset } = clauses
    // Les catégories que le lecteur ne voit pas sont écartées ici, avant tout : la page et le total s'en passent.
    const where = and(
      clauses.where,
      hiddenCategories.length > 0
        ? notInArray(auditLogs.category, [...hiddenCategories])
        : undefined
    )
    const [rows, [{ total }]] = await Promise.all([
      selectAuditLogs({
        ...BASE_COLUMNS,
        // Un chemin JSON, pas `data` en entier : le contexte, la clé de chaque champ modifié, le total d'une transaction (saisie, ou
        // instantané de la suppression).
        context: sql`${auditLogs.data} -> 'context'`.as("context"),
        changedFields: sql<
          string[] | null
        >`jsonb_path_query_array(${auditLogs.data}, '$.changes[*].field')`.as(
          "changed_fields"
        ),
        amount: sql<
          number | null
        >`coalesce(${auditLogs.data} #> '{input,total}', ${auditLogs.data} #> '{snapshot,total}')`.as(
          "amount"
        ),
        // Le client et le bien de la saisie d'une transaction (`#>>` rend du texte, `null` sans ce chemin).
        inputClient: sql<
          string | null
        >`${auditLogs.data} #>> '{input,clientId,label}'`.as("input_client"),
        inputProperty: sql<
          string | null
        >`${auditLogs.data} #>> '{input,propertyId,label}'`.as(
          "input_property"
        ),
      })
        .where(where)
        .orderBy(...orderBy)
        .limit(limit)
        .offset(offset) as unknown as Promise<AuditLogRow[]>,
      // La recherche lit le nom de l'auteur : le total passe par la même jointure.
      db
        .select({ total: count() })
        .from(auditLogs)
        .leftJoin(employees, eq(auditLogs.authorId, employees.id))
        .where(where),
    ])
    return { rows, total, totalPage: toPageCount(total, query.pageSize) }
  },

  async countCreations({ authorId, from, to }) {
    return db
      .select({
        action: auditLogs.action,
        category: auditLogs.category,
        total: count(),
      })
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.authorId, authorId),
          from ? gte(auditLogs.createdAt, from) : undefined,
          to ? lt(auditLogs.createdAt, to) : undefined,
          inArray(auditLogs.action, [...CREATION_ACTIONS])
        )
      )
      .groupBy(auditLogs.action, auditLogs.category)
  },

  async findById(id) {
    const [row] = (await selectAuditLogs({
      ...BASE_COLUMNS,
      data: auditLogs.data,
    })
      .where(eq(auditLogs.id, id))
      .limit(1)) as unknown as (AuditLogBaseRow & {
      data: AuditDataJson
    })[]
    return row ?? null
  },
}
