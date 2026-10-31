// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { Conflict, NotFound } from "@/core/http/http-errors"
import type { TransactionTypesSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import {
  ForbiddenError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import { TransactionTypesReadRepositoriesImpl } from "../repositories/read"
import { TransactionTypesWriteRepositoriesImpl } from "../repositories/write"
import { TransactionTypesServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  TransactionTypesReadRepositoriesImpl: {
    findById: vi.fn(),
    findByName: vi.fn(),
    findPage: vi.fn(),
    hasAny: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  TransactionTypesWriteRepositoriesImpl: {
    create: vi.fn(),
    createMany: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const read = vi.mocked(TransactionTypesReadRepositoriesImpl)
const write = vi.mocked(TransactionTypesWriteRepositoriesImpl)

const row: TransactionTypesSqlInfer = {
  id: "type-id",
  name: "Location LS",
  value: 20,
  operator: "decrease",
  commercialMode: "rental",
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T09:00:00Z"),
  deletedAt: null,
}

const transactionType = {
  id: "type-id",
  name: "Location LS",
  value: 20,
  operator: "decrease",
  commercialMode: "rental",
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
}

beforeEach(() => {
  vi.resetAllMocks()
  accounts.requirePermission.mockResolvedValue({} as never)
})

// Chaque méthode refuse avant de lire, d'écrire ou même de valider l'entrée.
describe.each([
  [
    "getById",
    "transaction-type:read",
    () => TransactionTypesServicesImpl.getById("type-id"),
  ],
  [
    "collections",
    "transaction-type:read",
    () => TransactionTypesServicesImpl.collections(),
  ],
  [
    "create",
    "transaction-type:create",
    () =>
      TransactionTypesServicesImpl.create({
        name: "Ventes LS",
        value: 1,
        operator: "increase",
        commercialMode: "rental",
      }),
  ],
  [
    "update",
    "transaction-type:update",
    () => TransactionTypesServicesImpl.update("type-id", { value: 2 }),
  ],
  [
    "delete",
    "transaction-type:delete",
    () => TransactionTypesServicesImpl.delete("type-id"),
  ],
  [
    "deleteMany",
    "transaction-type:delete",
    () => TransactionTypesServicesImpl.deleteMany({ ids: ["type-id"] }),
  ],
] as const)("%s : contrôle d'accès", (_name, permission, call) => {
  test(`exige ${permission}`, async () => {
    await call().catch(() => undefined)
    expect(accounts.requirePermission).toHaveBeenCalledWith(permission)
  })

  test("ForbiddenError sans la permission : ni lecture ni écriture", async () => {
    accounts.requirePermission.mockRejectedValue(new ForbiddenError(permission))
    await expect(call()).rejects.toBeInstanceOf(ForbiddenError)
    for (const method of [...Object.values(read), ...Object.values(write)]) {
      expect(method).not.toHaveBeenCalled()
    }
  })

  test("UnauthenticatedError sans session", async () => {
    accounts.requirePermission.mockRejectedValue(new UnauthenticatedError())
    await expect(call()).rejects.toBeInstanceOf(UnauthenticatedError)
  })
})

describe("getById", () => {
  test("renvoie le type, valeur négative comprise", async () => {
    read.findById.mockResolvedValue(row)
    expect(await TransactionTypesServicesImpl.getById("type-id")).toEqual(
      transactionType
    )
    expect(read.findById).toHaveBeenCalledWith("type-id")
  })

  test("NotFound si le type n'existe pas ou est supprimé", async () => {
    read.findById.mockResolvedValue(null)
    await expect(
      TransactionTypesServicesImpl.getById("nope")
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("ValidationError sur un identifiant vide : aucune lecture", async () => {
    await expect(
      TransactionTypesServicesImpl.getById(" ")
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findById).not.toHaveBeenCalled()
  })
})

describe("collections", () => {
  test("sans argument : première page, défauts transmis au repository", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 1, totalPage: 1 })
    const page = await TransactionTypesServicesImpl.collections()
    expect(read.findPage).toHaveBeenCalledWith({
      page: 1,
      pageSize: 25,
      orderDirection: "desc",
      orderBy: "createdAt",
      search: "",
    })
    expect(page).toEqual({
      items: [transactionType],
      total: 1,
      page: 1,
      pageSize: 25,
      pageCount: 1,
    })
  })

  test("transmet la recherche et le tri, et calcule le nombre de pages sur le total", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 41, totalPage: 3 })
    const page = await TransactionTypesServicesImpl.collections({
      search: " ls ",
      orderBy: "createdAt",
      orderDirection: "asc",
      page: 2,
      pageSize: 20,
    })
    expect(read.findPage).toHaveBeenCalledWith(
      expect.objectContaining({
        search: "ls",
        orderBy: "createdAt",
        orderDirection: "asc",
        page: 2,
        pageSize: 20,
      })
    )
    expect(page).toMatchObject({ total: 41, page: 2, pageCount: 3 })
  })

  test("transmet le filtre par sens au repository", async () => {
    read.findPage.mockResolvedValue({ rows: [], total: 0, totalPage: 0 })
    await TransactionTypesServicesImpl.collections({ operator: "decrease" })
    expect(read.findPage).toHaveBeenCalledWith(
      expect.objectContaining({ operator: "decrease" })
    )
  })

  test("ValidationError sur un sens inconnu : aucune lecture", async () => {
    await expect(
      TransactionTypesServicesImpl.collections({ operator: "plus" } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findPage).not.toHaveBeenCalled()
  })

  test("ValidationError sur une colonne de tri inconnue : aucune lecture", async () => {
    await expect(
      TransactionTypesServicesImpl.collections({
        orderBy: "deletedAt",
      } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findPage).not.toHaveBeenCalled()
  })
})

describe("create", () => {
  test("crée le type avec son pourcentage entier et son opérateur, et le renvoie", async () => {
    read.findByName.mockResolvedValue(null)
    write.create.mockResolvedValue(row)
    const created = await TransactionTypesServicesImpl.create({
      name: " Location LS ",
      value: 20,
      operator: "decrease",
      commercialMode: "rental",
    })
    expect(read.findByName).toHaveBeenCalledWith("Location LS")
    expect(write.create).toHaveBeenCalledWith({
      name: "Location LS",
      value: 20,
      operator: "decrease",
      commercialMode: "rental",
    })
    expect(created).toEqual(transactionType)
  })

  test("Conflict si un autre type porte déjà ce nom : aucune écriture", async () => {
    read.findByName.mockResolvedValue(row)
    await expect(
      TransactionTypesServicesImpl.create({
        name: "location ls",
        value: 1,
        operator: "increase",
        commercialMode: "rental",
      })
    ).rejects.toBeInstanceOf(Conflict)
    expect(write.create).not.toHaveBeenCalled()
  })

  test("ValidationError (nom vide, valeur ou opérateur absents, pourcentage décimal) : ni lecture ni écriture", async () => {
    await expect(
      TransactionTypesServicesImpl.create({
        name: "",
        value: 1,
        operator: "increase",
        commercialMode: "rental",
      })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      TransactionTypesServicesImpl.create({
        name: "Ventes LS",
        operator: "increase",
        commercialMode: "rental",
      } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      TransactionTypesServicesImpl.create({
        name: "Ventes LS",
        value: 20,
      } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      TransactionTypesServicesImpl.create({
        name: "Ventes LS",
        value: 0.8,
        operator: "decrease",
        commercialMode: "rental",
      })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findByName).not.toHaveBeenCalled()
    expect(write.create).not.toHaveBeenCalled()
  })
})

describe("update", () => {
  test("ne transmet que les champs envoyés ; la valeur seule ne cherche pas de doublon", async () => {
    write.update.mockResolvedValue({ ...row, value: 5 })
    const updated = await TransactionTypesServicesImpl.update("type-id", {
      value: 5,
    })
    expect(write.update).toHaveBeenCalledWith("type-id", { value: 5 })
    expect(updated.value).toBe(5)
    expect(read.findByName).not.toHaveBeenCalled()
  })

  test("le mode de commercialisation seul se modifie, sans chercher de doublon", async () => {
    write.update.mockResolvedValue({ ...row, commercialMode: "sale" })
    const updated = await TransactionTypesServicesImpl.update("type-id", {
      commercialMode: "sale",
    })
    expect(write.update).toHaveBeenCalledWith("type-id", {
      commercialMode: "sale",
    })
    expect(updated.commercialMode).toBe("sale")
    expect(read.findByName).not.toHaveBeenCalled()
  })

  test("l'opérateur seul se modifie, sans chercher de doublon", async () => {
    write.update.mockResolvedValue({ ...row, operator: "increase" })
    const updated = await TransactionTypesServicesImpl.update("type-id", {
      operator: "increase",
    })
    expect(write.update).toHaveBeenCalledWith("type-id", {
      operator: "increase",
    })
    expect(updated.operator).toBe("increase")
    expect(read.findByName).not.toHaveBeenCalled()
  })

  test("une valeur à zéro est bien transmise", async () => {
    write.update.mockResolvedValue({ ...row, value: 0 })
    await TransactionTypesServicesImpl.update("type-id", { value: 0 })
    expect(write.update).toHaveBeenCalledWith("type-id", { value: 0 })
  })

  test("garder son propre nom (casse changée) n'est pas un conflit", async () => {
    read.findByName.mockResolvedValue(row)
    write.update.mockResolvedValue({ ...row, name: "LOCATION LS" })
    await TransactionTypesServicesImpl.update("type-id", {
      name: "LOCATION LS",
    })
    expect(write.update).toHaveBeenCalledWith("type-id", {
      name: "LOCATION LS",
    })
  })

  test("Conflict si le nouveau nom est celui d'un autre type : aucune écriture", async () => {
    read.findByName.mockResolvedValue({ ...row, id: "other-id" })
    await expect(
      TransactionTypesServicesImpl.update("type-id", { name: "Ventes LS" })
    ).rejects.toBeInstanceOf(Conflict)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("NotFound si le type n'existe pas ou est supprimé", async () => {
    write.update.mockResolvedValue(null)
    await expect(
      TransactionTypesServicesImpl.update("nope", { value: 2 })
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("ValidationError sur une modification vide ou un identifiant vide : aucune écriture", async () => {
    await expect(
      TransactionTypesServicesImpl.update("type-id", {})
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      TransactionTypesServicesImpl.update(" ", { value: 2 })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.update).not.toHaveBeenCalled()
  })
})

describe("delete", () => {
  test("supprime le type", async () => {
    write.delete.mockResolvedValue(true)
    await expect(
      TransactionTypesServicesImpl.delete("type-id")
    ).resolves.toBeUndefined()
    expect(write.delete).toHaveBeenCalledWith("type-id")
  })

  test("NotFound si le type n'existe pas ou est déjà supprimé", async () => {
    write.delete.mockResolvedValue(false)
    await expect(
      TransactionTypesServicesImpl.delete("nope")
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("ValidationError sur un identifiant vide : aucune écriture", async () => {
    await expect(
      TransactionTypesServicesImpl.delete("")
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.delete).not.toHaveBeenCalled()
  })
})

describe("deleteMany", () => {
  test("résultat type par type : les supprimés en success, les autres en fail avec leur raison", async () => {
    write.deleteMany.mockResolvedValue(["a", "b"])
    expect(
      await TransactionTypesServicesImpl.deleteMany({
        ids: ["a", "inconnu", "b"],
      })
    ).toEqual({
      success: ["a", "b"],
      fail: [{ id: "inconnu", reason: "Type de transaction introuvable." }],
    })
    expect(write.deleteMany).toHaveBeenCalledWith(["a", "inconnu", "b"])
  })

  test("les deux listes gardent l'ordre de la demande, quel que soit l'ordre de la base", async () => {
    write.deleteMany.mockResolvedValue(["c", "a"])
    const result = await TransactionTypesServicesImpl.deleteMany({
      ids: ["a", "b", "c", "d"],
    })
    expect(result.success).toEqual(["a", "c"])
    expect(result.fail.map(({ id }) => id)).toEqual(["b", "d"])
  })

  test("aucun type trouvé : tout en fail, sans erreur", async () => {
    write.deleteMany.mockResolvedValue([])
    const result = await TransactionTypesServicesImpl.deleteMany({
      ids: ["a", "b"],
    })
    expect(result.success).toEqual([])
    expect(result.fail).toHaveLength(2)
  })

  test("un identifiant en double n'est transmis qu'une fois", async () => {
    write.deleteMany.mockResolvedValue(["a"])
    await TransactionTypesServicesImpl.deleteMany({ ids: ["a", "a"] })
    expect(write.deleteMany).toHaveBeenCalledWith(["a"])
  })

  test("ValidationError sur une sélection vide : aucune écriture", async () => {
    await expect(
      TransactionTypesServicesImpl.deleteMany({ ids: [] })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.deleteMany).not.toHaveBeenCalled()
  })
})

describe("seedDefaults", () => {
  test("table jamais remplie : crée les six types de la V1 dans l'ordre, en une seule requête", async () => {
    read.hasAny.mockResolvedValue(false)
    write.createMany.mockImplementation(async (data) =>
      data.map((item, index) => ({
        ...row,
        id: `type-${index}`,
        name: item.name,
        value: item.value,
        operator: item.operator ?? "decrease",
        commercialMode: item.commercialMode ?? "rental",
        createdAt: item.createdAt as Date,
      }))
    )

    const created = await TransactionTypesServicesImpl.seedDefaults()

    expect(write.createMany).toHaveBeenCalledTimes(1)
    const [data] = write.createMany.mock.calls[0]
    expect(data.map(({ name }) => name)).toEqual([
      "Location LS",
      "Ventes LS",
      "Location Las Venturas",
      "Ventes Las Venturas",
      "Location Blaine County",
      "Ventes Blaine County",
    ])
    expect(created).toHaveLength(6)
  })

  test("Blaine County : une réduction de 20 % ; les autres types sont des augmentations dont le pourcentage n'est pas encore connu : zéro, en attendant ; « Location » loue, « Ventes » vend", async () => {
    read.hasAny.mockResolvedValue(false)
    write.createMany.mockResolvedValue([])
    await TransactionTypesServicesImpl.seedDefaults()
    const [data] = write.createMany.mock.calls[0]
    expect(
      data.map(({ name, value, operator, commercialMode }) => [
        name,
        value,
        operator,
        commercialMode,
      ])
    ).toEqual([
      ["Location LS", 0, "increase", "rental"],
      ["Ventes LS", 0, "increase", "sale"],
      ["Location Las Venturas", 0, "increase", "rental"],
      ["Ventes Las Venturas", 0, "increase", "sale"],
      ["Location Blaine County", 20, "decrease", "rental"],
      ["Ventes Blaine County", 20, "decrease", "sale"],
    ])
  })

  test("pas de colonne position : les dates de création strictement croissantes donnent l'ordre", async () => {
    read.hasAny.mockResolvedValue(false)
    write.createMany.mockResolvedValue([])
    await TransactionTypesServicesImpl.seedDefaults()
    const [data] = write.createMany.mock.calls[0]
    const times = data.map(({ createdAt }) => (createdAt as Date).getTime())
    expect(times).toEqual([...times].sort((a, b) => a - b))
    expect(new Set(times).size).toBe(times.length)
  })

  test("idempotent : table déjà remplie (même vidée par suppression douce), ne touche à rien", async () => {
    read.hasAny.mockResolvedValue(true)
    expect(await TransactionTypesServicesImpl.seedDefaults()).toEqual([])
    expect(write.createMany).not.toHaveBeenCalled()
  })

  test("tourne sans session : aucun contrôle de permission", async () => {
    read.hasAny.mockResolvedValue(true)
    await TransactionTypesServicesImpl.seedDefaults()
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })
})
