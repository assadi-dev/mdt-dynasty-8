// @vitest-environment node
import { eq, isNotNull, isNull, sql } from "drizzle-orm"
import { drizzle } from "drizzle-orm/node-postgres"
import { pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core"
import { describe, expect, test } from "vitest"
import { z } from "zod"

import { booleanParam } from "@/core/params"

import { createCollectionQuerySchema } from "../dto/schema"
import type { CollectionConfig } from "../entities/services"
import { PaginationsServicesImpl } from "../services"

// Une ressource inventée : le service est générique, ces tests ne dépendent d'aucune table du
// projet. `drizzle.mock()` ne fait que produire le SQL : aucune connexion n'est ouverte.
const deviceStatus = pgEnum("device_status", ["ACTIVE", "LOCKED"])
const devices = pgTable("devices", {
  id: uuid("id").primaryKey(),
  name: text("name"),
  serial: text("serial").notNull(),
  status: deviceStatus("status").notNull(),
  archivedAt: timestamp("archived_at"),
  createdAt: timestamp("created_at").notNull(),
})

const schema = createCollectionQuerySchema({
  sortFields: ["name", "createdAt"],
  defaultOrderBy: "createdAt",
  filters: {
    status: z.enum(["ACTIVE", "LOCKED"]).optional(),
    archived: booleanParam("Filtre « archivé » invalide.").optional(),
  },
})

const config: CollectionConfig<z.infer<typeof schema>> = {
  sortable: { name: devices.name, createdAt: devices.createdAt },
  tieBreaker: devices.id,
  searchable: [devices.name, devices.serial],
  filters: {
    status: (value) => eq(devices.status, value),
    archived: (value) =>
      value ? isNotNull(devices.archivedAt) : isNull(devices.archivedAt),
  },
}

const db = drizzle.mock()

function toSQL(query: Record<string, unknown>) {
  const { where, orderBy, limit, offset } = PaginationsServicesImpl.toClauses(
    schema.parse(query),
    config
  )
  return db
    .select({ id: devices.id })
    .from(devices)
    .where(where)
    .orderBy(...orderBy)
    .limit(limit)
    .offset(offset)
    .toSQL()
}

describe("toClauses : tri et page", () => {
  test("trie par la colonne par défaut (sens décroissant), puis par la colonne de départage ; pas de décalage sur la première page", () => {
    expect(toSQL({})).toEqual({
      sql: 'select "id" from "devices" order by "devices"."created_at" desc, "devices"."id" asc limit $1',
      params: [25],
    })
  })

  test("trie par la colonne et le sens demandés", () => {
    expect(toSQL({ orderBy: "name", orderDirection: "asc" }).sql).toContain(
      'order by "devices"."name" asc, "devices"."id" asc'
    )
  })

  test("un champ de tri sur plusieurs colonnes les trie dans l'ordre, dans le même sens, avant le départage", () => {
    const { orderBy } = PaginationsServicesImpl.toClauses(
      schema.parse({ orderBy: "name", orderDirection: "desc" }),
      {
        ...config,
        sortable: { ...config.sortable, name: [devices.name, devices.serial] },
      }
    )
    const sql = db
      .select({ id: devices.id })
      .from(devices)
      .orderBy(...orderBy)
      .toSQL().sql
    expect(sql).toContain(
      'order by "devices"."name" desc, "devices"."serial" desc, "devices"."id" asc'
    )
  })

  test("saute les lignes des pages précédentes", () => {
    const { sql, params } = toSQL({ page: "3", pageSize: "10" })
    expect(sql).toContain("limit $1 offset $2")
    expect(params).toEqual([10, 20])
  })
})

describe("toClauses : recherche", () => {
  test("sans recherche, aucune condition", () => {
    expect(toSQL({}).sql).not.toContain("where")
    expect(toSQL({ search: "   " }).sql).not.toContain("where")
  })

  test("un mot se cherche dans chaque colonne", () => {
    const { sql, params } = toSQL({ search: "office" })
    expect(sql).toContain(
      'where ("devices"."name" ilike $1 or "devices"."serial" ilike $2)'
    )
    expect(params.slice(0, 2)).toEqual(["%office%", "%office%"])
  })

  test("chaque mot doit se retrouver (AND entre les mots, OR entre les colonnes)", () => {
    const { sql, params } = toSQL({ search: "dupont  jean" })
    expect(sql).toContain(
      'where (("devices"."name" ilike $1 or "devices"."serial" ilike $2) and ("devices"."name" ilike $3 or "devices"."serial" ilike $4))'
    )
    expect(params.slice(0, 4)).toEqual([
      "%dupont%",
      "%dupont%",
      "%jean%",
      "%jean%",
    ])
  })

  test("une colonne écrite en fonction reçoit le motif de chaque mot et écrit sa propre condition", () => {
    const { where } = PaginationsServicesImpl.toClauses(
      schema.parse({ search: "jean 50%" }),
      {
        ...config,
        searchable: [(pattern) => sql`custom(${pattern})`, devices.serial],
      }
    )
    const query = db.select({ id: devices.id }).from(devices).where(where)
    expect(query.toSQL().sql).toContain(
      'where ((custom($1) or "devices"."serial" ilike $2) and (custom($3) or "devices"."serial" ilike $4))'
    )
    expect(query.toSQL().params).toEqual([
      "%jean%",
      "%jean%",
      "%50\\%%",
      "%50\\%%",
    ])
  })

  test("`%`, `_` et `\\` saisis se cherchent tels quels", () => {
    expect(toSQL({ search: "50%_off\\" }).params[0]).toBe("%50\\%\\_off\\\\%")
  })
})

describe("toClauses : filtres", () => {
  test("applique chaque filtre donné, avec la recherche", () => {
    const { sql, params } = toSQL({ search: "office", status: "LOCKED" })
    expect(sql).toContain('and "devices"."status" = $3')
    expect(params[2]).toBe("LOCKED")
  })

  test("un filtre absent ne s'applique pas", () => {
    expect(toSQL({ status: "ACTIVE" }).sql).not.toContain("archived_at")
  })

  test("`false` est une vraie valeur de filtre, pas une absence", () => {
    expect(toSQL({ archived: "false" }).sql).toContain(
      '"devices"."archived_at" is null'
    )
    expect(toSQL({ archived: "true" }).sql).toContain(
      '"devices"."archived_at" is not null'
    )
  })
})
