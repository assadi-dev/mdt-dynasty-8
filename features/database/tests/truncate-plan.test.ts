// @vitest-environment node
import { is } from "drizzle-orm"
import { getTableConfig, PgTable } from "drizzle-orm/pg-core"
import { describe, expect, test } from "vitest"

import * as schemas from "@/db/schemas"

import { TRUNCATE_SCOPES } from "../dto/schema"
import { TRUNCATE_PLANS } from "../repositories/truncate-plan"

// Ce fichier garde le vidage de la base : il lit le schéma Drizzle lui-même, pour qu'une table ajoutée plus tard ne soit jamais vidée ou
// oubliée par hasard, et qu'un TRUNCATE ne parte jamais en erreur (ou, pire, en CASCADE) à cause d'une clé étrangère. Chaque règle vaut
// pour **chaque mode** de vidage.

const nameOf = (table: PgTable) => getTableConfig(table).name
const namesOf = (tables: readonly PgTable[]) => tables.map(nameOf)

const SCHEMA_TABLES = (Object.values(schemas) as unknown[]).filter(
  (value): value is PgTable => is(value, PgTable)
)

const foreignKeysOf = (tables: readonly PgTable[]) =>
  tables.flatMap((table) =>
    getTableConfig(table).foreignKeys.map((fk) => ({
      from: nameOf(table),
      to: nameOf(fk.reference().foreignTable),
      onDelete: fk.onDelete,
    }))
  )

test("le schéma compte des tables (le test ne tourne pas à vide)", () => {
  expect(SCHEMA_TABLES.length).toBeGreaterThan(20)
})

describe.each(TRUNCATE_SCOPES)(
  "plan du vidage de la base, mode « %s »",
  (scope) => {
    const plan = TRUNCATE_PLANS[scope]
    const PLAN = {
      wiped: namesOf(plan.wiped),
      filtered: namesOf(plan.filtered),
      cascaded: namesOf(plan.cascaded),
      kept: namesOf(plan.kept),
    }

    test("chaque table du schéma est classée dans une famille, et une seule : une table ajoutée doit être classée", () => {
      const planned = Object.values(PLAN).flat()
      const schemaNames = SCHEMA_TABLES.map(nameOf)
      expect(schemaNames.filter((name) => !planned.includes(name))).toEqual([])
      // Aucune table n'est classée deux fois, ni inconnue du schéma.
      expect(new Set(planned).size).toBe(planned.length)
      expect(planned.filter((name) => !schemaNames.includes(name))).toEqual([])
    })

    test("aucune table conservée, filtrée ou en cascade ne référence une table vidée : le TRUNCATE sans CASCADE ne partirait pas en erreur", () => {
      const wiped = new Set(PLAN.wiped)
      const offenders = foreignKeysOf([
        ...plan.filtered,
        ...plan.cascaded,
        ...plan.kept,
      ]).filter(({ to }) => wiped.has(to))
      expect(offenders).toEqual([])
    })

    test("les tables en cascade suivent bien leur table filtrée : `on delete cascade`, sans quoi la suppression d'un compte échouerait", () => {
      const filtered = new Set(PLAN.filtered)
      const links = foreignKeysOf(plan.cascaded).filter(({ to }) =>
        filtered.has(to)
      )
      // Chaque table en cascade tient à une table filtrée…
      expect(new Set(links.map(({ from }) => from))).toEqual(
        new Set(PLAN.cascaded)
      )
      // … par une clé qui la supprime avec elle.
      expect(links.filter(({ onDelete }) => onDelete !== "cascade")).toEqual([])
    })

    test("les comptes système survivent : `user`, `employees` et `medias` sont filtrés, jamais vidés", () => {
      expect(PLAN.filtered).toEqual(["user", "employees", "medias"])
      for (const name of ["user", "employees", "medias"]) {
        expect(PLAN.wiped).not.toContain(name)
      }
    })

    test("les réglages de l'agence sont conservés : rôles, permissions, marges, taxes, secteurs, types et catégories de biens", () => {
      expect(PLAN.kept).toEqual(
        expect.arrayContaining([
          "property_categories",
          "property_types",
          "role_permissions",
          "roles",
          "taxes",
          "transaction_types",
          "zones",
        ])
      )
    })

    test("le journal d'audit et les données d'activité sont vidés", () => {
      expect(PLAN.wiped).toEqual(
        expect.arrayContaining([
          "audit_logs",
          "clients",
          "transactions",
          "transaction_stats",
          "decorators",
        ])
      )
    })
  }
)

describe("le catalogue : vidé par « all », conservé par « catalog »", () => {
  const CATALOG = [
    "properties",
    "property_photos",
    "property_galleries",
    "gallery_categories",
    "featured_properties",
  ]

  test("« all » vide les biens, leurs photos, la galerie et les biens d'exception", () => {
    expect(namesOf(TRUNCATE_PLANS.all.wiped)).toEqual(
      expect.arrayContaining(CATALOG)
    )
    expect(TRUNCATE_PLANS.all.keepsPropertyMedias).toBe(false)
  })

  test("« catalog » garde les biens, leurs photos, la galerie et les biens d'exception — et les médias de ces photos", () => {
    const wiped = namesOf(TRUNCATE_PLANS.catalog.wiped)
    const kept = namesOf(TRUNCATE_PLANS.catalog.kept)
    for (const name of CATALOG) {
      expect(kept).toContain(name)
      expect(wiped).not.toContain(name)
    }
    expect(TRUNCATE_PLANS.catalog.keepsPropertyMedias).toBe(true)
  })

  test("les deux modes ne diffèrent que par le catalogue", () => {
    const all = new Set(namesOf(TRUNCATE_PLANS.all.wiped))
    const catalog = new Set(namesOf(TRUNCATE_PLANS.catalog.wiped))
    expect([...all].filter((name) => !catalog.has(name)).sort()).toEqual(
      [...CATALOG].sort()
    )
    expect([...catalog].filter((name) => !all.has(name))).toEqual([])
  })

  test("les secteurs (zones) sont conservés dans les deux modes : les marges les référencent", () => {
    for (const scope of TRUNCATE_SCOPES) {
      expect(namesOf(TRUNCATE_PLANS[scope].kept)).toContain("zones")
      expect(namesOf(TRUNCATE_PLANS[scope].wiped)).not.toContain("zones")
    }
  })
})
