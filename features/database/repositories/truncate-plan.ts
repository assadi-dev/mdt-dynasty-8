import type { PgTable } from "drizzle-orm/pg-core"

import {
  account,
  auditLogs,
  bookmarks,
  clientDocuments,
  clients,
  decorators,
  employeeSectors,
  employees,
  employeeSuspensions,
  employeeZones,
  featuredProperties,
  galleryCategories,
  medias,
  properties,
  propertyCategories,
  propertyGalleries,
  propertyPhotos,
  propertyTypes,
  rateLimit,
  rolePermissions,
  roles,
  session,
  taxes,
  transactionStats,
  transactions,
  transactionTypes,
  user,
  verification,
  zones,
} from "@/db/schemas"

import type { TruncateScope } from "../dto/schema"

// Le sort de **chaque table** dans un vidage de la base, pour chacun des deux modes (`TruncateScope`). Quatre familles, et
// `tests/truncate-plan.test.ts` échoue si une table du schéma n'est dans aucune famille d'un mode (une table ajoutée plus tard doit être
// classée, jamais vidée ou oubliée par hasard) ou si le plan ferait échouer le TRUNCATE.

// Vidées en entier, **dans les deux modes**, par un seul `TRUNCATE` (sans `CASCADE`, qui irait vider des tables qu'on garde : `medias`
// entraînerait les fiches des employés). PostgreSQL refuse de vider une table que référence une table non vidée : le test le vérifie.
const ALWAYS_WIPED = [
  auditLogs,
  bookmarks,
  clientDocuments,
  clients,
  decorators,
  rateLimit,
  transactionStats,
  transactions,
  verification,
] as const

// Le catalogue : les biens, leurs photos, la galerie de l'accueil et les biens d'exception. Vidé par `all`, **conservé par `catalog`**.
// Les photos d'un bien sont des médias : ils restent avec lui (`keepsPropertyMedias`).
const CATALOG_TABLES = [
  featuredProperties,
  galleryCategories,
  properties,
  propertyGalleries,
  propertyPhotos,
] as const

// Vidées par une requête : seuls les comptes système restent (le compte, sa fiche d'employé, et le média de sa photo) ; en mode `catalog`,
// les médias des photos des biens restent aussi.
const FILTERED = [user, employees, medias] as const

// Suivent les tables filtrées par leurs clés étrangères (`on delete cascade`) : leurs lignes partent avec le compte ou la fiche qui les porte,
// celles des comptes système restent. Rien à écrire.
const CASCADED = [
  account,
  session,
  employeeSectors,
  employeeZones,
  employeeSuspensions,
] as const

// Conservées dans les deux modes : les réglages de l'agence, nécessaires pour reprendre les données sans rien reconfigurer (les taxes n'ont
// pas de seed). Les types et les catégories de biens et les secteurs aussi : les biens et les marges les référencent.
const KEPT_SETTINGS = [
  propertyCategories,
  propertyTypes,
  rolePermissions,
  roles,
  taxes,
  transactionTypes,
  zones,
] as const

type AnyTable = PgTable

export type TruncatePlan = {
  wiped: readonly AnyTable[]
  filtered: readonly AnyTable[]
  cascaded: readonly AnyTable[]
  kept: readonly AnyTable[]
  // Les médias des photos des biens survivent (le catalogue est conservé : un bien sans photo n'existe pas).
  keepsPropertyMedias: boolean
}

export const TRUNCATE_PLANS: Record<TruncateScope, TruncatePlan> = {
  all: {
    wiped: [...ALWAYS_WIPED, ...CATALOG_TABLES],
    filtered: FILTERED,
    cascaded: CASCADED,
    kept: KEPT_SETTINGS,
    keepsPropertyMedias: false,
  },
  catalog: {
    wiped: ALWAYS_WIPED,
    filtered: FILTERED,
    cascaded: CASCADED,
    kept: [...KEPT_SETTINGS, ...CATALOG_TABLES],
    keepsPropertyMedias: true,
  },
}
