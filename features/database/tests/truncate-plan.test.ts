// @vitest-environment node
import { is } from "drizzle-orm"
import { getTableConfig, PgTable } from "drizzle-orm/pg-core"
import { describe, expect, test } from "vitest"

import * as schemas from "@/db/schemas"

import {
  CASCADED_TABLES,
  FILTERED_TABLES,
  KEPT_TABLES,
  WIPED_TABLES,
} from "../repositories/truncate-plan"

// Ce fichier garde le vidage de la base : il lit le schéma Drizzle lui-même, pour qu'une table ajoutée plus tard ne soit jamais vidée ou
// oubliée par hasard, et qu'un TRUNCATE ne parte jamais en erreur (ou, pire, en CASCADE) à cause d'une clé étrangère.

const nameOf = (table: PgTable) => getTableConfig(table).name

const SCHEMA_TABLES = (Object.values(schemas) as unknown[]).filter(
  (value): value is PgTable => is(value, PgTable)
)

// Les listes du plan sont des tuples de tables précises : on les lit comme des tables quelconques.
const tablesOf = (tables: readonly unknown[]) => tables as PgTable[]

const PLAN = {
  wiped: tablesOf(WIPED_TABLES).map(nameOf),
  filtered: tablesOf(FILTERED_TABLES).map(nameOf),
  cascaded: tablesOf(CASCADED_TABLES).map(nameOf),
  kept: tablesOf(KEPT_TABLES).map(nameOf),
}

describe("plan du vidage de la base", () => {
  test("le schéma compte des tables (le test ne tourne pas à vide)", () => {
    expect(SCHEMA_TABLES.length).toBeGreaterThan(20)
  })

  test("chaque table du schéma est classée dans une famille, et une seule : une table ajoutée doit être classée", () => {
    const planned = Object.values(PLAN).flat()
    const unplanned = SCHEMA_TABLES.map(nameOf).filter(
      (name) => !planned.includes(name)
    )
    expect(unplanned).toEqual([])
    // Aucune table n'est classée deux fois, ni inconnue du schéma.
    expect(new Set(planned).size).toBe(planned.length)
    expect(
      planned.filter((name) => !SCHEMA_TABLES.map(nameOf).includes(name))
    ).toEqual([])
  })

  test("aucune table conservée, filtrée ou en cascade ne référence une table vidée : le TRUNCATE sans CASCADE ne partirait pas en erreur", () => {
    const wiped = new Set(PLAN.wiped)
    const offenders = tablesOf([
      ...FILTERED_TABLES,
      ...CASCADED_TABLES,
      ...KEPT_TABLES,
    ])
      .flatMap((table) =>
        getTableConfig(table).foreignKeys.map((fk) => ({
          from: nameOf(table),
          to: getTableConfig(fk.reference().foreignTable).name,
        }))
      )
      .filter(({ to }) => wiped.has(to))
    expect(offenders).toEqual([])
  })

  test("les tables en cascade suivent bien leur table filtrée : `on delete cascade`, sans quoi la suppression d'un compte échouerait", () => {
    const filtered = new Set(PLAN.filtered)
    const links = tablesOf(CASCADED_TABLES)
      .flatMap((table) =>
        getTableConfig(table).foreignKeys.map((fk) => ({
          from: nameOf(table),
          to: getTableConfig(fk.reference().foreignTable).name,
          onDelete: fk.onDelete,
        }))
      )
      .filter(({ to }) => filtered.has(to))
    // Chaque table en cascade tient à une table filtrée…
    expect(new Set(links.map(({ from }) => from))).toEqual(
      new Set(PLAN.cascaded)
    )
    // … par une clé qui la supprime avec elle.
    expect(links.filter(({ onDelete }) => onDelete !== "cascade")).toEqual([])
  })

  test("les comptes système survivent : `user`, `employees` et `medias` sont filtrés, jamais vidés", () => {
    expect(PLAN.filtered).toEqual(["user", "employees", "medias"])
    expect(PLAN.wiped).not.toContain("user")
    expect(PLAN.wiped).not.toContain("employees")
    expect(PLAN.wiped).not.toContain("medias")
  })

  test("les réglages de l'agence sont conservés : rôles, permissions, marges, taxes, secteurs, types et catégories de biens", () => {
    expect([...PLAN.kept].sort()).toEqual(
      [
        "property_categories",
        "property_types",
        "role_permissions",
        "roles",
        "taxes",
        "transaction_types",
        "zones",
      ].sort()
    )
  })

  test("le journal d'audit et les données métier sont vidés", () => {
    expect(PLAN.wiped).toEqual(
      expect.arrayContaining([
        "audit_logs",
        "clients",
        "transactions",
        "properties",
        "decorators",
      ])
    )
  })
})
