import { afterEach, expect, test, vi } from "vitest"

import { auditSafely } from "../audit-safely"

afterEach(() => vi.restoreAllMocks())

test("rend ce que la préparation rend, synchrone ou asynchrone", async () => {
  expect(await auditSafely(() => 1)).toBe(1)
  expect(await auditSafely(async () => "a")).toBe("a")
  expect(await auditSafely(() => null)).toBeNull()
})

test("une panne est consignée et rend `null` : l'action n'échoue jamais", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {})
  expect(
    await auditSafely(() => {
      throw new Error("boom")
    })
  ).toBeNull()
  expect(
    await auditSafely(async () => {
      throw new Error("boom")
    })
  ).toBeNull()
  expect(error).toHaveBeenCalledTimes(2)
})
