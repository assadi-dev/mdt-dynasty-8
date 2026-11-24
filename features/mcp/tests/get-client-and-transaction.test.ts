// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { NotFound } from "@/core/http/http-errors"
import { ClientsServicesImpl } from "@/features/clients/services"
import { TransactionsServicesImpl } from "@/features/transactions/services"

import { registerGetClientTool } from "../tools/get-client"
import { registerGetTransactionTool } from "../tools/get-transaction"
import { declaredTool, jsonOf } from "./declared-tool"

vi.mock("@/features/clients/services", () => ({
  ClientsServicesImpl: { getById: vi.fn() },
}))
vi.mock("@/features/transactions/services", () => ({
  TransactionsServicesImpl: { getById: vi.fn() },
}))

const clients = vi.mocked(ClientsServicesImpl)
const transactions = vi.mocked(TransactionsServicesImpl)

beforeEach(() => {
  vi.resetAllMocks()
})

describe("get_client", () => {
  test("lit la fiche par son identifiant, en lecture seule", async () => {
    const created = new Date("2026-11-01T10:00:00.000Z")
    clients.getById.mockResolvedValue({
      id: "c1",
      firstName: "Dominic",
      lastName: "Weston",
      phone: "555-0100",
      gender: "male",
      isDead: false,
      contractCount: 2,
      documentCount: 0,
      createdAt: created,
      updatedAt: created,
    })
    const tool = declaredTool(registerGetClientTool)
    expect(tool.config.annotations?.readOnlyHint).toBe(true)
    const result = await tool.handler({ id: "c1" })
    expect(clients.getById).toHaveBeenCalledWith("c1")
    expect(jsonOf(result)).toMatchObject({ id: "c1", contractCount: 2 })
  })

  test("un client introuvable devient un résultat d'erreur avec le message du service", async () => {
    clients.getById.mockRejectedValue(new NotFound("Client introuvable."))
    const result = await declaredTool(registerGetClientTool).handler({
      id: "x",
    })
    expect(result.isError).toBe(true)
    expect(result.content[0].text).toBe("Client introuvable.")
  })
})

describe("get_transaction", () => {
  test("lit la transaction par son identifiant, en lecture seule", async () => {
    transactions.getById.mockResolvedValue({
      id: "t1",
      total: 125000,
    } as Awaited<ReturnType<typeof TransactionsServicesImpl.getById>>)
    const tool = declaredTool(registerGetTransactionTool)
    expect(tool.config.annotations?.readOnlyHint).toBe(true)
    const result = await tool.handler({ id: "t1" })
    expect(transactions.getById).toHaveBeenCalledWith("t1")
    expect(jsonOf(result)).toMatchObject({ id: "t1", total: 125000 })
  })

  test("une transaction introuvable devient un résultat d'erreur", async () => {
    transactions.getById.mockRejectedValue(
      new NotFound("Location ou vente introuvable.")
    )
    const result = await declaredTool(registerGetTransactionTool).handler({
      id: "x",
    })
    expect(result.isError).toBe(true)
    expect(result.content[0].text).toBe("Location ou vente introuvable.")
  })
})
