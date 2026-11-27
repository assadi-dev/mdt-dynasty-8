// @vitest-environment node
import { drizzle } from "drizzle-orm/node-postgres"
import { pgTable, text, uuid } from "drizzle-orm/pg-core"
import { describe, expect, test } from "vitest"

import { personNameSearch } from "../person-name"

// `drizzle.mock()` ne fait que produire le SQL : aucune connexion n'est ouverte.
const people = pgTable("people", {
  id: uuid("id").primaryKey(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
})

function toSQL(pattern: string) {
  return drizzle
    .mock()
    .select({ id: people.id })
    .from(people)
    .where(personNameSearch(people)(pattern))
    .toSQL()
}

describe("personNameSearch", () => {
  test("cherche le mot dans le prénom et le nom réunis", () => {
    expect(toSQL("%jean%").sql).toContain(
      `concat_ws(' ', "people"."first_name", "people"."last_name")`
    )
  })

  test("compare le nom et le mot de la même façon : sans casse, sans accents, une seule apostrophe", () => {
    const { sql, params } = toSQL("%mephisto%")
    const [name, pattern] = sql.split(" ilike ")
    for (const side of [name, pattern]) {
      expect(side).toContain("normalize(lower(")
      expect(side).toContain("'[\\u0300-\\u036f]'")
      expect(side).toContain("'[\\u2018\\u2019\\u02bb\\u02bc\\u00b4\\u0060]'")
    }
    expect(params).toEqual(["%mephisto%"])
  })
})
