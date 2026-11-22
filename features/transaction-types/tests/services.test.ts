// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { Conflict, NotFound } from "@/core/http/http-errors"
import type { TransactionTypesSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { AuditServicesImpl } from "@/features/audit/services"
import { ZonesServicesImpl } from "@/features/zones/services"
import {
  ForbiddenError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import type { TransactionTypeRow } from "../entities/repository"
import { TransactionTypesReadRepositoriesImpl } from "../repositories/read"
import { TransactionTypesWriteRepositoriesImpl } from "../repositories/write"
import { TransactionTypesServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn() },
}))
vi.mock("@/features/audit/services", async () => {
  const diff = await vi.importActual<
    typeof import("@/features/audit/entities/audit-diff")
  >("@/features/audit/entities/audit-diff")
  return {
    AuditServicesImpl: {
      record: vi.fn(),
      recordMany: vi.fn(),
      changes: diff.auditChanges,
      values: diff.auditValues,
    },
  }
})
vi.mock("@/features/zones/services", () => ({
  ZonesServicesImpl: { getById: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  TransactionTypesReadRepositoriesImpl: {
    findById: vi.fn(),
    findByIds: vi.fn(),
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
    updateManyZone: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const zones = vi.mocked(ZonesServicesImpl)
const audit = vi.mocked(AuditServicesImpl)
const read = vi.mocked(TransactionTypesReadRepositoriesImpl)
const write = vi.mocked(TransactionTypesWriteRepositoriesImpl)

const row: TransactionTypesSqlInfer = {
  id: "type-id",
  name: "Location LS",
  value: 20,
  operator: "decrease",
  commercialMode: "rental",
  zoneId: null,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T09:00:00Z"),
  deletedAt: null,
}

// Ce que les lectures rendent : la ligne et le nom de son secteur (`null` sans secteur).
const listed: TransactionTypeRow = { ...row, zoneName: null }

// Une marge du secteur « Nord ».
const NORD = { id: "zone-nord", name: "Nord" } as const
const listedNord: TransactionTypeRow = {
  ...row,
  zoneId: NORD.id,
  zoneName: NORD.name,
}

const transactionType = {
  id: "type-id",
  name: "Location LS",
  value: 20,
  operator: "decrease",
  commercialMode: "rental",
  zone: null,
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
  [
    "setZoneMany",
    "transaction-type:update",
    () =>
      TransactionTypesServicesImpl.setZoneMany({
        ids: ["type-id"],
        zoneId: NORD.id,
      }),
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
    read.findById.mockResolvedValue(listed)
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
    read.findPage.mockResolvedValue({ rows: [listed], total: 1, totalPage: 1 })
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
    read.findPage.mockResolvedValue({ rows: [listed], total: 41, totalPage: 3 })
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

  test("transmet le filtre par secteurs (plusieurs, « sans secteur » compris) au repository", async () => {
    read.findPage.mockResolvedValue({ rows: [], total: 0, totalPage: 0 })
    await TransactionTypesServicesImpl.collections({ zoneIds: [NORD.id] })
    expect(read.findPage).toHaveBeenLastCalledWith(
      expect.objectContaining({ zoneIds: [NORD.id] })
    )
    await TransactionTypesServicesImpl.collections({
      zoneIds: `${NORD.id},none`,
    } as never)
    expect(read.findPage).toHaveBeenLastCalledWith(
      expect.objectContaining({ zoneIds: [NORD.id, "none"] })
    )
  })

  test("une marge rendue avec son secteur : son identifiant et son nom", async () => {
    read.findPage.mockResolvedValue({
      rows: [listedNord],
      total: 1,
      totalPage: 1,
    })
    const page = await TransactionTypesServicesImpl.collections()
    expect(page.items[0].zone).toEqual(NORD)
  })

  test("un secteur introuvable à la jointure (zone supprimée) : la marge n'a plus de secteur à montrer", async () => {
    read.findPage.mockResolvedValue({
      rows: [{ ...row, zoneId: "zone-supprimee", zoneName: null }],
      total: 1,
      totalPage: 1,
    })
    const page = await TransactionTypesServicesImpl.collections()
    expect(page.items[0].zone).toBeNull()
  })

  test("ValidationError sur un filtre de secteur vide : aucune lecture", async () => {
    await expect(
      TransactionTypesServicesImpl.collections({ zoneIds: " " } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findPage).not.toHaveBeenCalled()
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

  test("sans secteur : aucune vérification de zone, `zoneId` absent de l'écriture", async () => {
    read.findByName.mockResolvedValue(null)
    write.create.mockResolvedValue(row)
    await TransactionTypesServicesImpl.create({
      name: "Location LS",
      value: 20,
      operator: "decrease",
      commercialMode: "rental",
    })
    expect(zones.getById).not.toHaveBeenCalled()
    expect(write.create).toHaveBeenCalledWith(
      expect.not.objectContaining({ zoneId: expect.anything() })
    )
    // Pas de secteur : la ligne écrite suffit, aucune relecture.
    expect(read.findById).not.toHaveBeenCalled()
  })

  test("avec un secteur : la zone est vérifiée, écrite, et la marge revient avec son nom", async () => {
    read.findByName.mockResolvedValue(null)
    zones.getById.mockResolvedValue({ ...NORD } as never)
    write.create.mockResolvedValue({ ...row, zoneId: NORD.id })
    read.findById.mockResolvedValue(listedNord)
    const created = await TransactionTypesServicesImpl.create({
      name: "Location LS",
      value: 20,
      operator: "decrease",
      commercialMode: "rental",
      zoneId: NORD.id,
    })
    expect(zones.getById).toHaveBeenCalledWith(NORD.id)
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({ zoneId: NORD.id })
    )
    expect(created.zone).toEqual(NORD)
  })

  test("un secteur vide est l'absence de secteur : `null`, aucune vérification", async () => {
    read.findByName.mockResolvedValue(null)
    write.create.mockResolvedValue(row)
    await TransactionTypesServicesImpl.create({
      name: "Location LS",
      value: 20,
      operator: "decrease",
      commercialMode: "rental",
      zoneId: "  ",
    })
    expect(zones.getById).not.toHaveBeenCalled()
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({ zoneId: null })
    )
  })

  test("un secteur inconnu : NotFound de la zone, aucune écriture", async () => {
    read.findByName.mockResolvedValue(null)
    zones.getById.mockRejectedValue(new NotFound("Zone introuvable."))
    await expect(
      TransactionTypesServicesImpl.create({
        name: "Location LS",
        value: 20,
        operator: "decrease",
        commercialMode: "rental",
        zoneId: "nope",
      })
    ).rejects.toBeInstanceOf(NotFound)
    expect(write.create).not.toHaveBeenCalled()
  })

  test("sans le droit de lire les zones : Forbidden, aucune écriture", async () => {
    read.findByName.mockResolvedValue(null)
    zones.getById.mockRejectedValue(new ForbiddenError("zone:read"))
    await expect(
      TransactionTypesServicesImpl.create({
        name: "Location LS",
        value: 20,
        operator: "decrease",
        commercialMode: "rental",
        zoneId: NORD.id,
      })
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(write.create).not.toHaveBeenCalled()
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

  test("changer de secteur : la zone est vérifiée, la marge revient avec le nouveau", async () => {
    zones.getById.mockResolvedValue({ ...NORD } as never)
    write.update.mockResolvedValue({ ...row, zoneId: NORD.id })
    read.findById.mockResolvedValue(listedNord)
    const updated = await TransactionTypesServicesImpl.update("type-id", {
      zoneId: NORD.id,
    })
    expect(zones.getById).toHaveBeenCalledWith(NORD.id)
    expect(write.update).toHaveBeenCalledWith("type-id", { zoneId: NORD.id })
    expect(updated.zone).toEqual(NORD)
    expect(read.findByName).not.toHaveBeenCalled()
  })

  test("`zoneId: null` détache la marge de son secteur, sans vérifier de zone", async () => {
    write.update.mockResolvedValue({ ...row, zoneId: null })
    const updated = await TransactionTypesServicesImpl.update("type-id", {
      zoneId: null,
    })
    expect(zones.getById).not.toHaveBeenCalled()
    expect(write.update).toHaveBeenCalledWith("type-id", { zoneId: null })
    expect(updated.zone).toBeNull()
  })

  test("un secteur vide détache aussi la marge (`null`)", async () => {
    write.update.mockResolvedValue(row)
    await TransactionTypesServicesImpl.update("type-id", { zoneId: "" })
    expect(write.update).toHaveBeenCalledWith("type-id", { zoneId: null })
  })

  test("un champ non envoyé ne touche pas au secteur", async () => {
    write.update.mockResolvedValue({ ...row, value: 3 })
    await TransactionTypesServicesImpl.update("type-id", { value: 3 })
    expect(write.update).toHaveBeenCalledWith("type-id", { value: 3 })
    expect(zones.getById).not.toHaveBeenCalled()
  })

  test("un secteur inconnu : NotFound de la zone, aucune écriture", async () => {
    zones.getById.mockRejectedValue(new NotFound("Zone introuvable."))
    await expect(
      TransactionTypesServicesImpl.update("type-id", { zoneId: "nope" })
    ).rejects.toBeInstanceOf(NotFound)
    expect(write.update).not.toHaveBeenCalled()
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

describe("setZoneMany", () => {
  test("affecte les marges au secteur : la zone est vérifiée une fois, résultat marge par marge", async () => {
    zones.getById.mockResolvedValue({ ...NORD } as never)
    write.updateManyZone.mockResolvedValue(["a", "b"])
    expect(
      await TransactionTypesServicesImpl.setZoneMany({
        ids: ["a", "inconnue", "b"],
        zoneId: NORD.id,
      })
    ).toEqual({
      success: ["a", "b"],
      fail: [{ id: "inconnue", reason: "Type de transaction introuvable." }],
    })
    expect(zones.getById).toHaveBeenCalledTimes(1)
    expect(zones.getById).toHaveBeenCalledWith(NORD.id)
    expect(write.updateManyZone).toHaveBeenCalledWith(
      ["a", "inconnue", "b"],
      NORD.id
    )
  })

  test("`zoneId: null` détache les marges de leur secteur, sans vérifier de zone", async () => {
    write.updateManyZone.mockResolvedValue(["a"])
    const result = await TransactionTypesServicesImpl.setZoneMany({
      ids: ["a"],
      zoneId: null,
    })
    expect(zones.getById).not.toHaveBeenCalled()
    expect(write.updateManyZone).toHaveBeenCalledWith(["a"], null)
    expect(result.success).toEqual(["a"])
  })

  test("un secteur vide détache aussi les marges (`null`)", async () => {
    write.updateManyZone.mockResolvedValue(["a"])
    await TransactionTypesServicesImpl.setZoneMany({ ids: ["a"], zoneId: "  " })
    expect(write.updateManyZone).toHaveBeenCalledWith(["a"], null)
  })

  test("secteur inconnu : NotFound de la zone, aucune marge modifiée", async () => {
    zones.getById.mockRejectedValue(new NotFound("Zone introuvable."))
    await expect(
      TransactionTypesServicesImpl.setZoneMany({ ids: ["a"], zoneId: "nope" })
    ).rejects.toBeInstanceOf(NotFound)
    expect(write.updateManyZone).not.toHaveBeenCalled()
  })

  test("les deux listes gardent l'ordre de la demande, quel que soit l'ordre de la base", async () => {
    zones.getById.mockResolvedValue({ ...NORD } as never)
    write.updateManyZone.mockResolvedValue(["c", "a"])
    const result = await TransactionTypesServicesImpl.setZoneMany({
      ids: ["a", "b", "c", "d"],
      zoneId: NORD.id,
    })
    expect(result.success).toEqual(["a", "c"])
    expect(result.fail.map(({ id }) => id)).toEqual(["b", "d"])
  })

  test("aucune marge trouvée : tout en fail, sans erreur", async () => {
    zones.getById.mockResolvedValue({ ...NORD } as never)
    write.updateManyZone.mockResolvedValue([])
    const result = await TransactionTypesServicesImpl.setZoneMany({
      ids: ["a", "b"],
      zoneId: NORD.id,
    })
    expect(result.success).toEqual([])
    expect(result.fail).toHaveLength(2)
  })

  test("un identifiant en double n'est transmis qu'une fois", async () => {
    zones.getById.mockResolvedValue({ ...NORD } as never)
    write.updateManyZone.mockResolvedValue(["a"])
    await TransactionTypesServicesImpl.setZoneMany({
      ids: ["a", "a"],
      zoneId: NORD.id,
    })
    expect(write.updateManyZone).toHaveBeenCalledWith(["a"], NORD.id)
  })

  test("ValidationError sur une sélection vide ou sans `zoneId` : aucune écriture", async () => {
    await expect(
      TransactionTypesServicesImpl.setZoneMany({ ids: [], zoneId: NORD.id })
    ).rejects.toBeInstanceOf(ValidationError)
    // Ne rien envoyer n'est pas « détacher » : le secteur est obligatoire, même `null`.
    await expect(
      TransactionTypesServicesImpl.setZoneMany({ ids: ["a"] } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.updateManyZone).not.toHaveBeenCalled()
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

describe("journal d'audit", () => {
  const SUD = { id: "zone-sud", name: "Sud" } as const

  beforeEach(() => {
    accounts.requirePermission.mockResolvedValue({
      employeeId: "emp-1",
    } as never)
    read.findByName.mockResolvedValue(null)
    read.findByIds.mockResolvedValue([])
  })

  test("création : la saisie (nom, pourcentage, sens, mode), l'auteur et la cible", async () => {
    write.create.mockResolvedValue(row)
    await TransactionTypesServicesImpl.create({
      name: "Location LS",
      value: 20,
      operator: "decrease",
      commercialMode: "rental",
    })
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "emp-1",
      action: "transaction-type.created",
      targetId: "type-id",
      targetLabel: "Location LS",
      searchTerms: [],
      data: {
        input: {
          name: "Location LS",
          value: 20,
          operator: "decrease",
          commercialMode: "rental",
        },
      },
    })
  })

  test("création avec un secteur : une référence figée, le nom du secteur cherchable", async () => {
    zones.getById.mockResolvedValue({ ...NORD } as never)
    write.create.mockResolvedValue({ ...row, zoneId: NORD.id })
    read.findById.mockResolvedValue(listedNord)
    await TransactionTypesServicesImpl.create({
      name: "Location LS",
      value: 20,
      operator: "decrease",
      commercialMode: "rental",
      zoneId: NORD.id,
    })
    const [event] = audit.record.mock.calls[0]
    expect(event.searchTerms).toEqual(["Nord"])
    expect(event.data?.input).toMatchObject({
      zoneId: { id: NORD.id, label: "Nord" },
    })
  })

  test("modification : l'ancienne et la nouvelle valeur ; l'ancien nom reste cherchable", async () => {
    read.findByIds.mockResolvedValue([listed])
    write.update.mockResolvedValue({
      ...row,
      name: "Location Vinewood",
      value: 25,
    })
    await TransactionTypesServicesImpl.update("type-id", {
      name: "Location Vinewood",
      value: 25,
    })
    expect(read.findByIds).toHaveBeenCalledWith(["type-id"])
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "emp-1",
      action: "transaction-type.updated",
      targetId: "type-id",
      targetLabel: "Location Vinewood",
      searchTerms: ["Location LS"],
      data: {
        changes: [
          { field: "name", from: "Location LS", to: "Location Vinewood" },
          { field: "value", from: 20, to: 25 },
        ],
      },
    })
  })

  test("modification du secteur : de rien au secteur, puis le secteur retiré", async () => {
    zones.getById.mockResolvedValue({ ...NORD } as never)
    read.findByIds.mockResolvedValue([listed])
    write.update.mockResolvedValue({ ...row, zoneId: NORD.id })
    read.findById.mockResolvedValue(listedNord)
    await TransactionTypesServicesImpl.update("type-id", { zoneId: NORD.id })
    expect(audit.record.mock.calls[0][0].data?.changes).toEqual([
      { field: "zoneId", from: null, to: { id: NORD.id, label: "Nord" } },
    ])

    read.findByIds.mockResolvedValue([listedNord])
    write.update.mockResolvedValue(row)
    await TransactionTypesServicesImpl.update("type-id", { zoneId: null })
    expect(audit.record.mock.calls[1][0].data?.changes).toEqual([
      { field: "zoneId", from: { id: NORD.id, label: "Nord" }, to: null },
    ])
  })

  test("aucune ligne quand rien ne change", async () => {
    read.findByIds.mockResolvedValue([listed])
    write.update.mockResolvedValue(row)
    await TransactionTypesServicesImpl.update("type-id", {
      name: "Location LS",
      value: 20,
    })
    expect(write.update).toHaveBeenCalledTimes(1)
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("suppression : l'instantané, relu avant d'être supprimé", async () => {
    read.findByIds.mockResolvedValue([listedNord])
    write.delete.mockImplementation(async () => {
      expect(read.findByIds).toHaveBeenCalledWith(["type-id"])
      return true
    })
    await TransactionTypesServicesImpl.delete("type-id")
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "emp-1",
      action: "transaction-type.deleted",
      targetId: "type-id",
      targetLabel: "Location LS",
      searchTerms: ["Nord"],
      data: {
        snapshot: {
          name: "Location LS",
          value: 20,
          operator: "decrease",
          commercialMode: "rental",
          zoneId: { id: NORD.id, label: "Nord" },
        },
      },
    })
  })

  test("suppression multiple : une ligne par marge réellement supprimée, en un lot, dans l'ordre de la demande", async () => {
    const other: TransactionTypeRow = { ...listed, id: "b", name: "Ventes LS" }
    read.findByIds.mockResolvedValue([other, listed])
    write.deleteMany.mockResolvedValue(["b", "type-id"])
    await TransactionTypesServicesImpl.deleteMany({
      ids: ["type-id", "ghost", "b"],
    })
    expect(audit.record).not.toHaveBeenCalled()
    const [events] = vi.mocked(audit.recordMany).mock.calls[0]
    expect(events.map((event) => event.targetId)).toEqual(["type-id", "b"])
    expect(
      events.every((event) => event.action === "transaction-type.deleted")
    ).toBe(true)
  })

  test("affectation à un secteur : une ligne par marge dont le secteur change, en un lot", async () => {
    zones.getById.mockResolvedValue({ ...NORD } as never)
    const sud: TransactionTypeRow = {
      ...listed,
      id: "c",
      name: "Ventes LS",
      zoneId: SUD.id,
      zoneName: SUD.name,
    }
    // `b` est déjà dans le secteur Nord : elle est « modifiée » en base mais rien ne change pour le journal.
    read.findByIds.mockResolvedValue([
      { ...listed, id: "a" },
      { ...listedNord, id: "b", name: "Ventes Blaine" },
      sud,
    ])
    write.updateManyZone.mockResolvedValue(["a", "b", "c"])
    await TransactionTypesServicesImpl.setZoneMany({
      ids: ["a", "b", "c", "ghost"],
      zoneId: NORD.id,
    })

    const [events] = vi.mocked(audit.recordMany).mock.calls[0]
    expect(events.map((event) => event.targetId)).toEqual(["a", "c"])
    expect(events[0].data?.changes).toEqual([
      { field: "zoneId", from: null, to: { id: NORD.id, label: "Nord" } },
    ])
    expect(events[1].data?.changes).toEqual([
      {
        field: "zoneId",
        from: { id: SUD.id, label: "Sud" },
        to: { id: NORD.id, label: "Nord" },
      },
    ])
    expect(events.every((event) => event.authorId === "emp-1")).toBe(true)
  })

  test("détacher les marges de leur secteur : le secteur retiré", async () => {
    read.findByIds.mockResolvedValue([{ ...listedNord, id: "a" }])
    write.updateManyZone.mockResolvedValue(["a"])
    await TransactionTypesServicesImpl.setZoneMany({ ids: ["a"], zoneId: null })
    const [events] = vi.mocked(audit.recordMany).mock.calls[0]
    expect(events[0].data?.changes).toEqual([
      { field: "zoneId", from: { id: NORD.id, label: "Nord" }, to: null },
    ])
  })

  test("affectation sans aucune marge modifiée : rien n'est écrit", async () => {
    zones.getById.mockResolvedValue({ ...NORD } as never)
    write.updateManyZone.mockResolvedValue([])
    await TransactionTypesServicesImpl.setZoneMany({
      ids: ["a"],
      zoneId: NORD.id,
    })
    expect(audit.recordMany).not.toHaveBeenCalled()
  })

  test("un compte sans fiche employé : l'auteur est `null`", async () => {
    accounts.requirePermission.mockResolvedValue({ employeeId: null } as never)
    write.create.mockResolvedValue(row)
    await TransactionTypesServicesImpl.create({
      name: "Location LS",
      value: 20,
      operator: "decrease",
      commercialMode: "rental",
    })
    expect(audit.record.mock.calls[0][0].authorId).toBeNull()
  })

  test("rien n'est écrit quand l'action est refusée (nom pris, introuvable)", async () => {
    read.findByName.mockResolvedValue(row)
    await expect(
      TransactionTypesServicesImpl.create({
        name: "Location LS",
        value: 20,
        operator: "decrease",
        commercialMode: "rental",
      })
    ).rejects.toBeInstanceOf(Conflict)
    write.delete.mockResolvedValue(false)
    await expect(
      TransactionTypesServicesImpl.delete("type-id")
    ).rejects.toBeInstanceOf(NotFound)
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("une panne de lecture de l'avant ne fait pas échouer l'action : la ligne manque", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    read.findByIds.mockRejectedValue(new Error("boom"))
    write.delete.mockResolvedValue(true)
    await expect(
      TransactionTypesServicesImpl.delete("type-id")
    ).resolves.toBeUndefined()
    expect(audit.record).not.toHaveBeenCalled()
    expect(error).toHaveBeenCalled()
    error.mockRestore()
  })

  test("le seed n'écrit rien dans le journal", async () => {
    read.hasAny.mockResolvedValue(false)
    write.createMany.mockResolvedValue([row])
    await TransactionTypesServicesImpl.seedDefaults()
    expect(audit.record).not.toHaveBeenCalled()
    expect(audit.recordMany).not.toHaveBeenCalled()
  })
})
