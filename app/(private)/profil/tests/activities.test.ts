// @vitest-environment node
import { describe, expect, test } from "vitest"

import { formatKpiDelta } from "../services/activities"

// Le regroupement par jour et le montant du fil sont testés avec le journal partagé (`lib/tests/audit-log-format.test.ts`).
describe("formatKpiDelta", () => {
  test("hausse, stabilité, baisse", () => {
    expect(formatKpiDelta(2)).toBe("+2 vs période précédente")
    expect(formatKpiDelta(0)).toBe("= période précédente")
    expect(formatKpiDelta(-3)).toBe("−3 vs période précédente")
  })
})
