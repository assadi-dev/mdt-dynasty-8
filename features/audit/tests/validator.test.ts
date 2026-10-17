// @vitest-environment node
import { describe, expect, test } from "vitest"

import { auditValidator } from "../dto/validator"

describe("validateListMyActivities", () => {
  test("applique les défauts : tout, 30 jours, première page", () => {
    const result = auditValidator.validateListMyActivities({})
    expect(result.data).toEqual({
      type: "all",
      search: "",
      period: "30d",
      offset: 0,
    })
  })

  test("retire les espaces autour de la recherche", () => {
    const result = auditValidator.validateListMyActivities({
      search: "  villa ",
    })
    expect(result.data?.search).toBe("villa")
  })

  test("refuse un type ou une période inconnus, un décalage négatif", () => {
    expect(auditValidator.validateListMyActivities({ type: "x" }).success).toBe(
      false
    )
    expect(
      auditValidator.validateListMyActivities({ period: "1y" }).success
    ).toBe(false)
    expect(
      auditValidator.validateListMyActivities({ offset: -1 }).success
    ).toBe(false)
  })

  test("refuse une recherche trop longue", () => {
    const result = auditValidator.validateListMyActivities({
      search: "a".repeat(101),
    })
    expect(result.success).toBe(false)
  })
})

describe("validateActivitySummary", () => {
  test("30 jours par défaut, refuse une période inconnue", () => {
    expect(auditValidator.validateActivitySummary({}).data?.period).toBe("30d")
    expect(
      auditValidator.validateActivitySummary({ period: "7d" }).data?.period
    ).toBe("7d")
    expect(
      auditValidator.validateActivitySummary({ period: "x" }).success
    ).toBe(false)
  })
})
