// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { NotFound } from "@/core/http/http-errors"
import { TransactionsServicesImpl } from "@/features/transactions/services"
import { ForbiddenError } from "@/lib/errors"

import { MCP_STATUS_BATCH_MAX } from "../dto/schema"
import { registerSetManyTransactionsStatusTool } from "../tools/set-many-transactions-status"
import { registerSetTransactionStatusTool } from "../tools/set-transaction-status"
import { declaredTool, jsonOf } from "./declared-tool"

vi.mock("@/features/transactions/services", () => ({
  TransactionsServicesImpl: { update: vi.fn(), setStatusMany: vi.fn() },
}))

const transactions = vi.mocked(TransactionsServicesImpl)
const requireWriteAccess = vi.fn()

const single = () =>
  declaredTool((server) =>
    registerSetTransactionStatusTool(server, requireWriteAccess)
  )
const many = () =>
  declaredTool((server) =>
    registerSetManyTransactionsStatusTool(server, requireWriteAccess)
  )

beforeEach(() => {
  vi.resetAllMocks()
  requireWriteAccess.mockResolvedValue(undefined)
  transactions.update.mockResolvedValue({
    id: "t1",
    status: "terminated",
  } as Awaited<ReturnType<typeof transactions.update>>)
  transactions.setStatusMany.mockResolvedValue({
    success: ["t1"],
    fail: [{ id: "t2", reason: "Location ou vente introuvable." }],
  })
})

describe.each([
  ["set_transaction_status", single, { id: "t1", status: "terminated" }],
  ["set_many_transactions_status", many, { ids: ["t1"], status: "terminated" }],
] as const)("%s : un outil qui écrit", (name, tool, input) => {
  test("se déclare comme une écriture à confirmer", () => {
    expect(tool().name).toBe(name)
    expect(tool().config.annotations).toMatchObject({
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
    })
  })

  test("sans mcp:write : refus lisible, rien n'est écrit", async () => {
    requireWriteAccess.mockRejectedValue(new ForbiddenError("mcp:write"))
    const result = await tool().handler({ ...input })
    expect(result.isError).toBe(true)
    expect(result.content[0].text).toContain("mcp:write")
    expect(transactions.update).not.toHaveBeenCalled()
    expect(transactions.setStatusMany).not.toHaveBeenCalled()
  })

  test("l'entrée refuse un statut inconnu ou absent", () => {
    const { inputSchema } = tool().config
    expect(inputSchema?.safeParse(input).success).toBe(true)
    expect(
      inputSchema?.safeParse({ ...input, status: "annulee" }).success
    ).toBe(false)
    expect(
      inputSchema?.safeParse({ ...input, status: undefined }).success
    ).toBe(false)
  })
})

describe("set_transaction_status", () => {
  test("n'envoie que le statut au service et rend la transaction à jour", async () => {
    const result = await single().handler({
      id: "t1",
      status: "terminated",
      keyNumber: "intrus",
    })
    expect(transactions.update).toHaveBeenCalledWith("t1", {
      status: "terminated",
    })
    expect(jsonOf(result)).toMatchObject({ id: "t1", status: "terminated" })
  })

  test("une transaction inconnue rend le message du service", async () => {
    transactions.update.mockRejectedValue(
      new NotFound("Location ou vente introuvable.")
    )
    const result = await single().handler({ id: "x", status: "ongoing" })
    expect(result.isError).toBe(true)
    expect(result.content[0].text).toBe("Location ou vente introuvable.")
  })
})

describe("set_many_transactions_status", () => {
  test("rend le résultat élément par élément", async () => {
    const result = await many().handler({
      ids: ["t1", "t2"],
      status: "missing",
    })
    expect(transactions.setStatusMany).toHaveBeenCalledWith({
      ids: ["t1", "t2"],
      status: "missing",
    })
    expect(jsonOf(result)).toEqual({
      success: ["t1"],
      fail: [{ id: "t2", reason: "Location ou vente introuvable." }],
    })
  })

  test(`l'entrée demande de 1 à ${MCP_STATUS_BATCH_MAX} identifiants`, () => {
    const { inputSchema } = many().config
    const ids = (count: number) =>
      Array.from({ length: count }, (_, index) => `t${index}`)
    const parse = (count: number) =>
      inputSchema?.safeParse({ ids: ids(count), status: "ongoing" }).success
    expect(parse(0)).toBe(false)
    expect(parse(MCP_STATUS_BATCH_MAX)).toBe(true)
    expect(parse(MCP_STATUS_BATCH_MAX + 1)).toBe(false)
  })
})
