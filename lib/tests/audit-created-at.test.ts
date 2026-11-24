import { describe, expect, test } from "vitest"

import { auditCreatedAt } from "../audit-created-at"

const createdAt = "2025-03-04T05:06:07.000Z"

describe("auditCreatedAt", () => {
  test("le rôle système date la ligne du journal de la date imposée de la fiche", () => {
    expect(auditCreatedAt({ role: { kind: "system" } }, createdAt)).toEqual(
      new Date(createdAt)
    )
  })

  test.each([
    ["un rôle par défaut", { role: { kind: "default" } }],
    ["un rôle personnalisé", { role: { kind: "custom" } }],
    ["un compte sans rôle", { role: null }],
    ["un compte sans rôle lu", {}],
  ])(
    "%s ne peut pas antidater le journal : la base date la ligne à l'écriture",
    (_label, user) => {
      expect(auditCreatedAt(user, createdAt)).toBeUndefined()
    }
  )

  test("sans date imposée, la ligne n'est pas datée, même pour le rôle système", () => {
    expect(auditCreatedAt({ role: { kind: "system" } }, undefined)).toBe(
      undefined
    )
  })
})
