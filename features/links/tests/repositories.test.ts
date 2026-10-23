// @vitest-environment node
import { PgDialect } from "drizzle-orm/pg-core"
import { beforeEach, describe, expect, test, vi } from "vitest"

import type { LinksDeleteScope } from "../entities/repository"
import { LinksWriteRepositoriesImpl } from "../repositories/write"

// La base est remplacée par une chaîne qui garde la clause `where` de la mise à jour : on lit le SQL
// qu'elle donnerait, sans connexion. C'est la dernière garde de la suppression multiple.
const captured = vi.hoisted(() => ({
  where: undefined as unknown,
  set: undefined as unknown,
}))

vi.mock("@/db", () => ({
  db: {
    update: () => ({
      set: (values: unknown) => {
        captured.set = values
        return {
          where: (clause: unknown) => {
            captured.where = clause
            return { returning: async () => [{ id: "deleted" }] }
          },
        }
      },
    }),
  },
}))

const dialect = new PgDialect()
const query = () =>
  dialect.sqlToQuery(captured.where as Parameters<PgDialect["sqlToQuery"]>[0])

const scope = (fields: Partial<LinksDeleteScope> = {}): LinksDeleteScope => ({
  employeeId: "employee-id",
  ownPublic: false,
  anyPublic: false,
  ...fields,
})

beforeEach(() => {
  captured.where = undefined
  captured.set = undefined
})

describe("deleteMany — la requête ne touche que ce que la portée permet", () => {
  test("par défaut : seulement les liens personnels de l'employé, jamais les liens publics", async () => {
    await LinksWriteRepositoriesImpl.deleteMany(["a", "b"], scope())

    const { sql, params } = query()
    expect(sql).toContain('"bookmarks"."is_public" = $')
    expect(sql).toContain('"bookmarks"."employee_id" = $')
    expect(sql).toContain('"bookmarks"."deleted_at" is null')
    expect(params).toEqual(
      expect.arrayContaining(["a", "b", "employee-id", false])
    )
    // Aucune branche qui accepterait un lien public.
    expect(params).not.toContain(true)
  })

  test("avec ownPublic : ses propres liens publics en plus", async () => {
    await LinksWriteRepositoriesImpl.deleteMany(
      ["a"],
      scope({ ownPublic: true })
    )

    const { sql, params } = query()
    expect(params).toEqual(expect.arrayContaining([true, false]))
    expect(sql.match(/"bookmarks"."employee_id" = \$/g)).toHaveLength(2)
  })

  test("avec anyPublic : tous les liens publics, sans condition d'auteur", async () => {
    await LinksWriteRepositoriesImpl.deleteMany(
      ["a"],
      scope({ ownPublic: true, anyPublic: true })
    )

    const { sql } = query()
    // Les deux branches « à moi » plus une branche « public » sans auteur.
    expect(sql.match(/"bookmarks"."employee_id" = \$/g)).toHaveLength(2)
    expect(sql.match(/"bookmarks"."is_public" = \$/g)).toHaveLength(3)
  })

  test("sans fiche employé : aucune branche « à moi » ; sans anyPublic, aucune requête", async () => {
    const deleted = await LinksWriteRepositoriesImpl.deleteMany(
      ["a"],
      scope({ employeeId: null, ownPublic: true })
    )

    expect(deleted).toEqual([])
    expect(captured.where).toBeUndefined()
  })

  test("sans fiche employé, un Admin ne touche que les liens publics", async () => {
    await LinksWriteRepositoriesImpl.deleteMany(
      ["a"],
      scope({ employeeId: null, anyPublic: true })
    )

    const { sql, params } = query()
    expect(sql).not.toContain('"bookmarks"."employee_id" = $')
    expect(params).toEqual(expect.arrayContaining(["a", true]))
  })

  test("écrit une suppression douce et rend les ids supprimés", async () => {
    const deleted = await LinksWriteRepositoriesImpl.deleteMany(["a"], scope())

    expect(deleted).toEqual(["deleted"])
    expect(captured.set).toEqual({ deletedAt: expect.any(Date) })
  })
})
