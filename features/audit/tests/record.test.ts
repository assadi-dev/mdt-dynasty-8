// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { AccountsServicesImpl } from "@/features/accounts/services"
import { ValidationError } from "@/lib/errors"

import { AuditServicesImpl } from "../services"
import { AuditWriteRepositoriesImpl } from "../repositories/write"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requireUser: vi.fn(), requirePermission: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  AuditReadRepositoriesImpl: {
    findPage: vi.fn(),
    findById: vi.fn(),
    countCreations: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  AuditWriteRepositoriesImpl: { createMany: vi.fn() },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const createMany = vi.mocked(AuditWriteRepositoriesImpl.createMany)
let consoleError: ReturnType<typeof vi.spyOn>

const clientCreated = (label: string) => ({
  authorId: "emp-1",
  action: "client.created" as const,
  targetId: `id-${label}`,
  targetLabel: label,
  data: { input: { firstName: label } },
})

beforeEach(() => {
  vi.resetAllMocks()
  createMany.mockResolvedValue(undefined)
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => consoleError.mockRestore())

describe("record", () => {
  test("écrit une ligne : ressource et catégorie du catalogue, texte de recherche normalisé", async () => {
    await AuditServicesImpl.record({
      ...clientCreated("Lester Crest"),
      searchTerms: ["Éclipse"],
    })
    expect(createMany).toHaveBeenCalledTimes(1)
    expect(createMany).toHaveBeenCalledWith([
      {
        authorId: "emp-1",
        action: "client.created",
        resource: "client",
        category: "client",
        targetId: "id-Lester Crest",
        targetLabel: "Lester Crest",
        searchText: "lester crest eclipse",
        batchId: null,
        data: { v: 1, input: { firstName: "Lester Crest" } },
      },
    ])
  })

  test("une transaction est rangée en vente ou en location selon son mode", async () => {
    const base = {
      authorId: "emp-1",
      action: "transaction.created" as const,
      data: { input: { total: 1250000 } },
    }
    await AuditServicesImpl.record({
      ...base,
      data: { ...base.data, context: { commercialMode: "sale" } },
    })
    await AuditServicesImpl.record({
      ...base,
      data: { ...base.data, context: { commercialMode: "rental" } },
    })
    const categories = createMany.mock.calls.map(([rows]) => rows[0].category)
    expect(categories).toEqual(["sale", "rental"])
  })

  test("sans auteur ni cible (une action du système) : écrit quand même", async () => {
    await AuditServicesImpl.record({
      authorId: null,
      action: "account.sign-in",
    })
    expect(createMany.mock.calls[0][0][0]).toMatchObject({
      authorId: null,
      targetId: null,
      searchText: "",
      data: { v: 1 },
    })
  })

  test("n'exige ni session ni permission : la connexion s'écrit sans session", async () => {
    await AuditServicesImpl.record({
      authorId: "emp-1",
      action: "account.sign-in",
    })
    expect(accounts.requireUser).not.toHaveBeenCalled()
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })

  test("ne lève jamais : une ligne invalide est consignée et rien n'est écrit", async () => {
    await expect(
      AuditServicesImpl.record({ authorId: "emp-1", action: "client.updated" })
    ).resolves.toBeUndefined()
    expect(createMany).not.toHaveBeenCalled()
    expect(consoleError).toHaveBeenCalledTimes(1)
  })

  test("ne lève jamais : une base qui refuse est consignée", async () => {
    createMany.mockRejectedValue(new Error("connexion perdue"))
    await expect(
      AuditServicesImpl.record(clientCreated("Lester"))
    ).resolves.toBeUndefined()
    expect(consoleError).toHaveBeenCalledTimes(1)
  })

  test("une transaction sans mode est refusée plutôt que rangée au hasard", async () => {
    await AuditServicesImpl.record({
      authorId: "emp-1",
      action: "transaction.deleted",
      data: { snapshot: { total: 1 } },
    })
    expect(createMany).not.toHaveBeenCalled()
    expect(consoleError).toHaveBeenCalled()
  })
})

describe("record : l'équipe (la fiche d'un employé)", () => {
  const employee = {
    authorId: "emp-1",
    targetId: "emp-2",
    targetLabel: "Dominic Weston",
  }

  test("toute ligne d'employé est rangée dans la catégorie « équipe », sur la ressource « employee »", async () => {
    await AuditServicesImpl.record({
      ...employee,
      action: "employee.created",
      data: { input: { firstName: "Dominic" } },
    })
    await AuditServicesImpl.record({
      ...employee,
      action: "employee.updated",
      data: { changes: [{ field: "firstName", from: "Dom", to: "Dominic" }] },
    })
    await AuditServicesImpl.record({
      ...employee,
      action: "employee.deleted",
      data: { snapshot: { firstName: "Dominic" } },
    })
    const rows = createMany.mock.calls.map(([written]) => written[0])
    expect(rows.map((row) => [row.action, row.resource, row.category])).toEqual(
      [
        ["employee.created", "employee", "team"],
        ["employee.updated", "employee", "team"],
        ["employee.deleted", "employee", "team"],
      ]
    )
  })

  test("une suspension et sa levée sont des événements : le contexte suffit, sans saisie ni changement", async () => {
    await AuditServicesImpl.record({
      ...employee,
      action: "employee.suspended",
      data: {
        context: {
          reason: "Absences répétées",
          startedAt: "2026-11-01T10:00:00.000Z",
          endedAt: null,
        },
      },
    })
    await AuditServicesImpl.record({
      ...employee,
      action: "employee.suspension-lifted",
    })
    expect(consoleError).not.toHaveBeenCalled()
    const rows = createMany.mock.calls.map(([written]) => written[0])
    expect(rows.map((row) => [row.action, row.category])).toEqual([
      ["employee.suspended", "team"],
      ["employee.suspension-lifted", "team"],
    ])
    expect(rows[0].data).toMatchObject({
      context: { reason: "Absences répétées", endedAt: null },
    })
  })

  test("une modification sans changement ou une suppression sans instantané sont refusées, comme pour les autres ressources", async () => {
    await AuditServicesImpl.record({
      ...employee,
      action: "employee.updated",
      data: { changes: [] },
    })
    await AuditServicesImpl.record({
      ...employee,
      action: "employee.deleted",
    })
    expect(createMany).not.toHaveBeenCalled()
  })

  test("le téléphone de la fiche est cherchable, normalisé", async () => {
    await AuditServicesImpl.record({
      ...employee,
      action: "employee.updated",
      searchTerms: ["555-1728", "Dominic Weston"],
      data: { changes: [{ field: "phone", from: null, to: "555-1728" }] },
    })
    expect(createMany.mock.calls[0][0][0].searchText).toBe(
      "dominic weston 555-1728 dominic weston"
    )
  })
})

describe("recordMany : une action groupée", () => {
  test("les lignes partagent un même lot, en une seule requête", async () => {
    await AuditServicesImpl.recordMany([
      clientCreated("A"),
      clientCreated("B"),
      clientCreated("C"),
    ])
    expect(createMany).toHaveBeenCalledTimes(1)
    const rows = createMany.mock.calls[0][0]
    expect(rows).toHaveLength(3)
    const batchIds = new Set(rows.map((row) => row.batchId))
    expect(batchIds.size).toBe(1)
    expect([...batchIds][0]).toMatch(/^[0-9a-f-]{36}$/)
  })

  test("un lot déjà donné est gardé", async () => {
    await AuditServicesImpl.recordMany([
      { ...clientCreated("A"), batchId: "lot-1" },
      { ...clientCreated("B"), batchId: "lot-1" },
    ])
    expect(createMany.mock.calls[0][0].map((row) => row.batchId)).toEqual([
      "lot-1",
      "lot-1",
    ])
  })

  test("un seul élément n'a pas de lot", async () => {
    await AuditServicesImpl.recordMany([clientCreated("A")])
    expect(createMany.mock.calls[0][0][0].batchId).toBeNull()
  })

  test("une ligne invalide est écartée, les autres s'écrivent", async () => {
    await AuditServicesImpl.recordMany([
      clientCreated("A"),
      { authorId: "emp-1", action: "client.deleted" },
      clientCreated("C"),
    ])
    const rows = createMany.mock.calls[0][0]
    expect(rows.map((row) => row.targetLabel)).toEqual(["A", "C"])
    expect(consoleError).toHaveBeenCalledTimes(1)
  })

  test("aucune ligne valide : rien n'est écrit", async () => {
    await AuditServicesImpl.recordMany([])
    expect(createMany).not.toHaveBeenCalled()
  })
})

describe("changes et values", () => {
  test("changes rend ce qui a changé sur les champs du catalogue", () => {
    expect(
      AuditServicesImpl.changes("client", { phone: "1" }, { phone: "2" })
    ).toEqual([{ field: "phone", from: "1", to: "2" }])
  })

  test("values rend la saisie sans les champs vides", () => {
    expect(
      AuditServicesImpl.values("client", { firstName: "L", phone: "" })
    ).toEqual({ firstName: "L" })
  })
})

describe("row : la ligne sans l'écrire", () => {
  const sale = {
    authorId: "emp-1",
    action: "transaction.created" as const,
    targetId: "tx-1",
    targetLabel: "Villa Éclipse",
    searchTerms: ["Mitch Crown"],
    data: {
      input: { total: 1250000 },
      context: { commercialMode: "sale" },
    },
  }

  test("rend la ligne que record écrirait, sans rien écrire", () => {
    expect(AuditServicesImpl.row(sale)).toEqual({
      authorId: "emp-1",
      action: "transaction.created",
      resource: "transaction",
      category: "sale",
      targetId: "tx-1",
      targetLabel: "Villa Éclipse",
      searchText: "villa eclipse mitch crown",
      batchId: null,
      data: {
        v: 1,
        input: { total: 1250000 },
        context: { commercialMode: "sale" },
      },
    })
    expect(createMany).not.toHaveBeenCalled()
  })

  test("sans date, la base date la ligne à l'écriture : pas de createdAt", () => {
    expect(AuditServicesImpl.row(sale)).not.toHaveProperty("createdAt")
  })

  test("avec une date dans l'événement, la ligne est datée de celle-ci", () => {
    const createdAt = new Date("2026-06-01T20:10:00.000Z")
    expect(AuditServicesImpl.row({ ...sale, createdAt }).createdAt).toEqual(
      createdAt
    )
  })

  test("lève sur une action invalide (record, lui, la consigne et continue)", () => {
    expect(() =>
      AuditServicesImpl.row({ authorId: "emp-1", action: "client.updated" })
    ).toThrow(ValidationError)
    // Une transaction sans son mode n'a pas de catégorie.
    expect(() =>
      AuditServicesImpl.row({ ...sale, data: { input: { total: 1 } } })
    ).toThrow(ValidationError)
  })
})

describe("record : une action d'origine ancienne", () => {
  test("une ligne datée est écrite à sa date (la reprise de la V1), les autres à l'instant de l'écriture", async () => {
    const createdAt = new Date("2025-03-04T05:06:07.000Z")
    await AuditServicesImpl.record({
      ...clientCreated("Lester Crest"),
      createdAt,
    })
    await AuditServicesImpl.record(clientCreated("Michael De Santa"))

    const [dated, undated] = createMany.mock.calls.map(([rows]) => rows[0])
    expect(dated.createdAt).toEqual(createdAt)
    expect(undated).not.toHaveProperty("createdAt")
  })
})
