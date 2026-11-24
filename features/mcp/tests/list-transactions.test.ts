// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { TransactionsServicesImpl } from "@/features/transactions/services"
import { ForbiddenError } from "@/lib/errors"

import {
  mcpListClientTransactionsInputSchema,
  mcpListTransactionsInputSchema,
} from "../dto/schema"
import { registerListClientTransactionsTool } from "../tools/list-client-transactions"
import { registerListTransactionsTool } from "../tools/list-transactions"
import { declaredTool, jsonOf } from "./declared-tool"

vi.mock("@/features/transactions/services", () => ({
  TransactionsServicesImpl: {
    collections: vi.fn(),
    collectionsByClient: vi.fn(),
  },
}))

const transactions = vi.mocked(TransactionsServicesImpl)
const emptyPage = { items: [], total: 0, page: 1, pageSize: 10, pageCount: 0 }

beforeEach(() => {
  vi.resetAllMocks()
  transactions.collections.mockResolvedValue(emptyPage)
  transactions.collectionsByClient.mockResolvedValue(emptyPage)
})

describe("list_transactions", () => {
  test("est déclaré en lecture seule", () => {
    expect(
      declaredTool(registerListTransactionsTool).config.annotations
        ?.readOnlyHint
    ).toBe(true)
  })

  test("transmet tous les filtres au service, 10 par page par défaut", async () => {
    const { handler } = declaredTool(registerListTransactionsTool)
    await handler({
      search: "weston",
      statuses: ["ongoing", "terminated"],
      commercialMode: "rental",
      transactionTypeIds: ["t1"],
      zoneIds: ["z1", "none"],
      categoryId: "cat",
      propertyTypeId: "pt",
      clientId: "c1",
      propertyId: "p1",
      sellerId: "s1",
      orderBy: "total",
      orderDirection: "desc",
    })
    expect(transactions.collections).toHaveBeenCalledWith({
      pageSize: 10,
      search: "weston",
      statuses: ["ongoing", "terminated"],
      commercialMode: "rental",
      transactionTypeIds: ["t1"],
      zoneIds: ["z1", "none"],
      categoryId: "cat",
      propertyTypeId: "pt",
      clientId: "c1",
      propertyId: "p1",
      sellerId: "s1",
      orderBy: "total",
      orderDirection: "desc",
    })
  })

  test("une taille de page choisie l'emporte sur le défaut", async () => {
    await declaredTool(registerListTransactionsTool).handler({ pageSize: 40 })
    expect(transactions.collections).toHaveBeenCalledWith({ pageSize: 40 })
  })

  test("rend la page en JSON", async () => {
    transactions.collections.mockResolvedValue({ ...emptyPage, total: 3 })
    const result = await declaredTool(registerListTransactionsTool).handler({})
    expect(jsonOf(result)).toMatchObject({ total: 3, page: 1 })
  })

  test("un refus de droits devient un résultat d'erreur lisible", async () => {
    transactions.collections.mockRejectedValue(
      new ForbiddenError("transaction:read")
    )
    const result = await declaredTool(registerListTransactionsTool).handler({})
    expect(result.isError).toBe(true)
    expect(result.content[0].text).toContain("transaction:read")
  })
})

describe("list_client_transactions", () => {
  test("le client est le premier argument du service, pas un filtre de la query", async () => {
    const { handler } = declaredTool(registerListClientTransactionsTool)
    await handler({ clientId: "c1", statuses: ["ongoing"], pageSize: 5 })
    expect(transactions.collectionsByClient).toHaveBeenCalledWith("c1", {
      pageSize: 5,
      statuses: ["ongoing"],
    })
    expect(transactions.collections).not.toHaveBeenCalled()
  })

  test("10 par page par défaut", async () => {
    await declaredTool(registerListClientTransactionsTool).handler({
      clientId: "c1",
    })
    expect(transactions.collectionsByClient).toHaveBeenCalledWith("c1", {
      pageSize: 10,
    })
  })
})

describe("schémas d'entrée pour le modèle", () => {
  test("list_client_transactions exige le client, list_transactions non", () => {
    expect(mcpListClientTransactionsInputSchema.safeParse({}).success).toBe(
      false
    )
    expect(
      mcpListClientTransactionsInputSchema.safeParse({ clientId: "c1" }).success
    ).toBe(true)
    expect(mcpListTransactionsInputSchema.safeParse({}).success).toBe(true)
  })

  test("un statut inconnu, un mode inconnu, une liste vide et 51 par page sont refusés", () => {
    const refused = (input: object) =>
      mcpListTransactionsInputSchema.safeParse(input).success === false
    expect(refused({ statuses: ["annulee"] })).toBe(true)
    expect(refused({ commercialMode: "echange" })).toBe(true)
    expect(refused({ statuses: [] })).toBe(true)
    expect(refused({ pageSize: 51 })).toBe(true)
    expect(refused({ orderBy: "prix" })).toBe(true)
  })
})
