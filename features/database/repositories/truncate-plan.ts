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

// Le sort de **chaque table** dans un vidage de la base. Quatre familles, et `tests/truncate-plan.test.ts` échoue si une table du schéma n'est
// dans aucune (une table ajoutée plus tard doit être classée, jamais vidée ou oubliée par hasard) ou si le plan ferait échouer le TRUNCATE.

// Vidées en entier, par un seul `TRUNCATE` (sans `CASCADE`, qui irait vider des tables qu'on garde : `medias` entraînerait les fiches des
// employés). PostgreSQL refuse de vider une table que référence une table non vidée : le test le vérifie.
export const WIPED_TABLES = [
  auditLogs,
  bookmarks,
  clientDocuments,
  clients,
  decorators,
  featuredProperties,
  galleryCategories,
  properties,
  propertyGalleries,
  propertyPhotos,
  rateLimit,
  transactionStats,
  transactions,
  verification,
] as const

// Vidées par une requête : seuls les comptes système restent (le compte, sa fiche d'employé, et le média de sa photo).
export const FILTERED_TABLES = [user, employees, medias] as const

// Suivent les tables filtrées par leurs clés étrangères (`on delete cascade`) : leurs lignes partent avec le compte ou la fiche qui les porte,
// celles des comptes système restent. Rien à écrire.
export const CASCADED_TABLES = [
  account,
  session,
  employeeSectors,
  employeeZones,
  employeeSuspensions,
] as const

// Conservées : les réglages de l'agence, nécessaires pour reprendre les données sans rien reconfigurer (les taxes n'ont pas de seed).
export const KEPT_TABLES = [
  propertyCategories,
  propertyTypes,
  rolePermissions,
  roles,
  taxes,
  transactionTypes,
  zones,
] as const
