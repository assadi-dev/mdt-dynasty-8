// @vitest-environment node
import { sql, type SQL } from "drizzle-orm"
import { PgDialect } from "drizzle-orm/pg-core"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { listCatalogDecoratorsSchema } from "../dto/schema"
import { DecoratorsReadRepositoriesImpl } from "../repositories/read"

// La base est remplacée par une chaîne qui garde les clauses `where` et `order by` des lectures : on lit le SQL qu'elles
// donneraient, sans connexion. C'est la garde de la recherche publique : elle ne doit jamais toucher aux coordonnées.
const captured = vi.hoisted(() => ({
  wheres: [] as unknown[],
  orderBy: [] as unknown[],
}))

vi.mock("@/db", () => {
  function chain(result: unknown, keepWhere = true) {
    const query = {
      from: () => query,
      leftJoin: () => query,
      where: (clause: unknown) => {
        if (keepWhere) captured.wheres.push(clause)
        return query
      },
      orderBy: (...clauses: unknown[]) => {
        captured.orderBy = clauses
        return query
      },
      limit: () => query,
      offset: () => query,
      then: (resolve: (value: unknown) => void) => resolve(result),
    }
    return query
  }
  return {
    db: {
      // `{ id }` seul : la sous-requête du nombre de réalisations, dont le `where` n'est pas celui d'une lecture.
      select: (fields: Record<string, unknown>) =>
        chain("total" in fields ? [{ total: 0 }] : [], !("id" in fields)),
      $count: () => 0,
    },
  }
})

const dialect = new PgDialect()
const toQuery = (clause: unknown) => dialect.sqlToQuery(clause as SQL)

// Les colonnes que la recherche publique ne doit jamais lire.
const PRIVATE_COLUMNS = ['"phone"', '"email"', '"experience"']

const catalogPage = (query: Record<string, unknown>) =>
  DecoratorsReadRepositoriesImpl.findCatalogPage(
    listCatalogDecoratorsSchema.parse(query)
  )

const listPage = (query: Record<string, unknown>) =>
  DecoratorsReadRepositoriesImpl.findPage({
    page: 1,
    pageSize: 25,
    search: "",
    orderBy: "createdAt",
    orderDirection: "desc",
    ...query,
  })

beforeEach(() => {
  captured.wheres = []
  captured.orderBy = []
})

describe("findCatalogPage — la recherche publique", () => {
  test("ne cherche que dans le prénom, le nom et le type de décoration", async () => {
    await catalogPage({ search: "555-9073" })

    // La page et son total : le même `where`.
    expect(captured.wheres).toHaveLength(2)
    const { sql: where, params } = toQuery(captured.wheres[0])
    expect(where).toContain('"decorators"."first_name" ilike')
    expect(where).toContain('"decorators"."last_name" ilike')
    expect(where).toContain('"decorators"."decoration_type" ilike')
    for (const column of PRIVATE_COLUMNS) expect(where).not.toContain(column)
    expect(params).toContain("%555-9073%")
    expect(toQuery(captured.wheres[1])).toEqual(toQuery(captured.wheres[0]))
  })

  test("un email cherché ne touche pas non plus la colonne de l'email", async () => {
    await catalogPage({ search: "sarah.perez@mail.fb" })
    const { sql: where } = toQuery(captured.wheres[0])
    for (const column of PRIVATE_COLUMNS) expect(where).not.toContain(column)
  })

  test("garde les décorateurs supprimés hors de la liste", async () => {
    await catalogPage({ search: "perez" })
    expect(toQuery(captured.wheres[0]).sql).toContain(
      '"decorators"."deleted_at" is null'
    )
  })

  test("par défaut : les derniers inscrits d'abord, puis l'id", async () => {
    await catalogPage({})
    expect(toQuery(sql.join(captured.orderBy as SQL[], sql`, `)).sql).toBe(
      '"decorators"."created_at" desc, "decorators"."id" asc'
    )
  })

  test("par nom : le nom de famille, puis le prénom, de A à Z, puis l'id", async () => {
    await catalogPage({ orderBy: "lastName", orderDirection: "asc" })
    expect(toQuery(sql.join(captured.orderBy as SQL[], sql`, `)).sql).toBe(
      '"decorators"."last_name" asc, "decorators"."first_name" asc, "decorators"."id" asc'
    )
  })

  test("de Z à A : le prénom suit le même sens", async () => {
    await catalogPage({ orderBy: "lastName", orderDirection: "desc" })
    expect(toQuery(sql.join(captured.orderBy as SQL[], sql`, `)).sql).toBe(
      '"decorators"."last_name" desc, "decorators"."first_name" desc, "decorators"."id" asc'
    )
  })

  test("les plus anciens d'abord", async () => {
    await catalogPage({ orderBy: "createdAt", orderDirection: "asc" })
    expect(toQuery(sql.join(captured.orderBy as SQL[], sql`, `)).sql).toBe(
      '"decorators"."created_at" asc, "decorators"."id" asc'
    )
  })
})

describe("findPage — la liste du back-office ne change pas", () => {
  test("cherche toujours aussi dans le téléphone, l'email et l'expérience", async () => {
    await listPage({ search: "555" })
    const { sql: where } = toQuery(captured.wheres[0])
    for (const column of PRIVATE_COLUMNS) expect(where).toContain(column)
  })
})
