// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { Conflict, NotFound } from "@/core/http/http-errors"
import type { PropertyTypesSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import {
  ForbiddenError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import { PropertyTypesReadRepositoriesImpl } from "../repositories/read"
import { PropertyTypesWriteRepositoriesImpl } from "../repositories/write"
import { PropertyTypesServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  PropertyTypesReadRepositoriesImpl: {
    findById: vi.fn(),
    findByName: vi.fn(),
    findPage: vi.fn(),
    findVisible: vi.fn(),
    lastPosition: vi.fn(),
    hasAny: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  PropertyTypesWriteRepositoriesImpl: {
    create: vi.fn(),
    createMany: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const read = vi.mocked(PropertyTypesReadRepositoriesImpl)
const write = vi.mocked(PropertyTypesWriteRepositoriesImpl)

const row: PropertyTypesSqlInfer = {
  id: "type-id",
  name: "Prestige Sud",
  position: 6,
  isVisible: true,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T09:00:00Z"),
  deletedAt: null,
}

const propertyType = {
  id: "type-id",
  name: "Prestige Sud",
  position: 6,
  isVisible: true,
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
    "property-type:read",
    () => PropertyTypesServicesImpl.getById("type-id"),
  ],
  [
    "collections",
    "property-type:read",
    () => PropertyTypesServicesImpl.collections(),
  ],
  [
    "create",
    "property-type:create",
    () => PropertyTypesServicesImpl.create({ name: "Garage" }),
  ],
  [
    "update",
    "property-type:update",
    () => PropertyTypesServicesImpl.update("type-id", { isVisible: false }),
  ],
  [
    "delete",
    "property-type:delete",
    () => PropertyTypesServicesImpl.delete("type-id"),
  ],
  [
    "deleteMany",
    "property-type:delete",
    () => PropertyTypesServicesImpl.deleteMany({ ids: ["type-id"] }),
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
  test("renvoie le type", async () => {
    read.findById.mockResolvedValue(row)
    expect(await PropertyTypesServicesImpl.getById("type-id")).toEqual(
      propertyType
    )
    expect(read.findById).toHaveBeenCalledWith("type-id")
  })

  test("NotFound si le type n'existe pas ou est supprimé", async () => {
    read.findById.mockResolvedValue(null)
    await expect(
      PropertyTypesServicesImpl.getById("nope")
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("ValidationError sur un identifiant vide : aucune lecture", async () => {
    await expect(PropertyTypesServicesImpl.getById(" ")).rejects.toBeInstanceOf(
      ValidationError
    )
    expect(read.findById).not.toHaveBeenCalled()
  })
})

// Seule lecture publique de la feature : le filtre « Type » de la Galerie du catalogue.
describe("visible", () => {
  test("est publique : aucune session ni permission n'est lue", async () => {
    read.findVisible.mockResolvedValue([row])
    await PropertyTypesServicesImpl.visible()
    expect(accounts.requirePermission).not.toHaveBeenCalled()
    expect(read.findVisible).toHaveBeenCalledTimes(1)
  })

  test("ne rend que l'identifiant et le nom, dans l'ordre du repository", async () => {
    read.findVisible.mockResolvedValue([
      row,
      { ...row, id: "autre-id", name: "Garage", position: 7 },
    ])
    expect(await PropertyTypesServicesImpl.visible()).toEqual([
      { id: "type-id", name: "Prestige Sud" },
      { id: "autre-id", name: "Garage" },
    ])
  })

  test("aucun type visible : une liste vide", async () => {
    read.findVisible.mockResolvedValue([])
    expect(await PropertyTypesServicesImpl.visible()).toEqual([])
  })
})

describe("collections", () => {
  test("sans argument : première page, défauts transmis au repository", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 1, totalPage: 1 })
    const page = await PropertyTypesServicesImpl.collections()
    expect(read.findPage).toHaveBeenCalledWith({
      page: 1,
      pageSize: 25,
      orderDirection: "desc",
      orderBy: "createdAt",
      search: "",
    })
    expect(page).toEqual({
      items: [propertyType],
      total: 1,
      page: 1,
      pageSize: 25,
      pageCount: 1,
    })
  })

  test("transmet le tri par position et le filtre de visibilité", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 41, totalPage: 3 })
    const page = await PropertyTypesServicesImpl.collections({
      search: " prestige ",
      isVisible: true,
      orderBy: "position",
      orderDirection: "asc",
      page: 2,
      pageSize: 20,
    })
    expect(read.findPage).toHaveBeenCalledWith(
      expect.objectContaining({
        search: "prestige",
        isVisible: true,
        orderBy: "position",
        orderDirection: "asc",
        page: 2,
        pageSize: 20,
      })
    )
    expect(page).toMatchObject({ total: 41, page: 2, pageCount: 3 })
  })

  test("ValidationError sur une colonne de tri inconnue : aucune lecture", async () => {
    await expect(
      PropertyTypesServicesImpl.collections({ orderBy: "deletedAt" } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findPage).not.toHaveBeenCalled()
  })
})

describe("create", () => {
  test("crée le type avec la position demandée, visible par défaut", async () => {
    read.findByName.mockResolvedValue(null)
    write.create.mockResolvedValue(row)
    const created = await PropertyTypesServicesImpl.create({
      name: " Prestige Sud ",
      position: 6,
    })
    expect(read.findByName).toHaveBeenCalledWith("Prestige Sud")
    expect(write.create).toHaveBeenCalledWith({
      name: "Prestige Sud",
      position: 6,
      isVisible: true,
    })
    // La position fournie dispense de chercher la dernière.
    expect(read.lastPosition).not.toHaveBeenCalled()
    expect(created).toEqual(propertyType)
  })

  test("sans position, le type passe après le dernier", async () => {
    read.findByName.mockResolvedValue(null)
    read.lastPosition.mockResolvedValue(10)
    write.create.mockResolvedValue({ ...row, position: 11 })
    await PropertyTypesServicesImpl.create({ name: "Hangar", isVisible: false })
    expect(write.create).toHaveBeenCalledWith({
      name: "Hangar",
      position: 11,
      isVisible: false,
    })
  })

  test("sans aucun type, le premier prend la position 1", async () => {
    read.findByName.mockResolvedValue(null)
    read.lastPosition.mockResolvedValue(0)
    write.create.mockResolvedValue({ ...row, position: 1 })
    await PropertyTypesServicesImpl.create({ name: "Hangar" })
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({ position: 1 })
    )
  })

  test("Conflict si un autre type porte déjà ce nom : aucune écriture", async () => {
    read.findByName.mockResolvedValue(row)
    await expect(
      PropertyTypesServicesImpl.create({ name: "prestige sud" })
    ).rejects.toBeInstanceOf(Conflict)
    expect(write.create).not.toHaveBeenCalled()
  })

  test("ValidationError : ni lecture ni écriture", async () => {
    await expect(
      PropertyTypesServicesImpl.create({ name: "" })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findByName).not.toHaveBeenCalled()
    expect(write.create).not.toHaveBeenCalled()
  })
})

describe("update", () => {
  test("ne transmet que les champs envoyés", async () => {
    write.update.mockResolvedValue({ ...row, isVisible: false })
    const updated = await PropertyTypesServicesImpl.update("type-id", {
      isVisible: false,
    })
    expect(write.update).toHaveBeenCalledWith("type-id", { isVisible: false })
    expect(updated.isVisible).toBe(false)
    // Le nom n'est pas touché : pas de recherche de doublon.
    expect(read.findByName).not.toHaveBeenCalled()
  })

  test("garder son propre nom (casse changée) n'est pas un conflit", async () => {
    read.findByName.mockResolvedValue(row)
    write.update.mockResolvedValue({ ...row, name: "PRESTIGE SUD" })
    await PropertyTypesServicesImpl.update("type-id", { name: "PRESTIGE SUD" })
    expect(write.update).toHaveBeenCalledWith("type-id", {
      name: "PRESTIGE SUD",
    })
  })

  test("Conflict si le nouveau nom est celui d'un autre type : aucune écriture", async () => {
    read.findByName.mockResolvedValue({ ...row, id: "other-id" })
    await expect(
      PropertyTypesServicesImpl.update("type-id", { name: "Garage" })
    ).rejects.toBeInstanceOf(Conflict)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("NotFound si le type n'existe pas ou est supprimé", async () => {
    write.update.mockResolvedValue(null)
    await expect(
      PropertyTypesServicesImpl.update("nope", { position: 2 })
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("ValidationError sur une modification vide ou un identifiant vide : aucune écriture", async () => {
    await expect(
      PropertyTypesServicesImpl.update("type-id", {})
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      PropertyTypesServicesImpl.update(" ", { position: 2 })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.update).not.toHaveBeenCalled()
  })
})

describe("delete", () => {
  test("supprime le type", async () => {
    write.delete.mockResolvedValue(true)
    await expect(
      PropertyTypesServicesImpl.delete("type-id")
    ).resolves.toBeUndefined()
    expect(write.delete).toHaveBeenCalledWith("type-id")
  })

  test("NotFound si le type n'existe pas ou est déjà supprimé", async () => {
    write.delete.mockResolvedValue(false)
    await expect(
      PropertyTypesServicesImpl.delete("nope")
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("ValidationError sur un identifiant vide : aucune écriture", async () => {
    await expect(PropertyTypesServicesImpl.delete("")).rejects.toBeInstanceOf(
      ValidationError
    )
    expect(write.delete).not.toHaveBeenCalled()
  })
})

describe("deleteMany", () => {
  test("résultat type par type : les supprimés en success, les autres en fail avec leur raison", async () => {
    write.deleteMany.mockResolvedValue(["a", "b"])
    expect(
      await PropertyTypesServicesImpl.deleteMany({ ids: ["a", "inconnu", "b"] })
    ).toEqual({
      success: ["a", "b"],
      fail: [{ id: "inconnu", reason: "Type de bien introuvable." }],
    })
    expect(write.deleteMany).toHaveBeenCalledWith(["a", "inconnu", "b"])
  })

  test("les deux listes gardent l'ordre de la demande, quel que soit l'ordre de la base", async () => {
    write.deleteMany.mockResolvedValue(["c", "a"])
    const result = await PropertyTypesServicesImpl.deleteMany({
      ids: ["a", "b", "c", "d"],
    })
    expect(result.success).toEqual(["a", "c"])
    expect(result.fail.map(({ id }) => id)).toEqual(["b", "d"])
  })

  test("aucun type trouvé : tout en fail, sans erreur", async () => {
    write.deleteMany.mockResolvedValue([])
    const result = await PropertyTypesServicesImpl.deleteMany({
      ids: ["a", "b"],
    })
    expect(result.success).toEqual([])
    expect(result.fail).toHaveLength(2)
  })

  test("un identifiant en double n'est transmis qu'une fois", async () => {
    write.deleteMany.mockResolvedValue(["a"])
    await PropertyTypesServicesImpl.deleteMany({ ids: ["a", "a"] })
    expect(write.deleteMany).toHaveBeenCalledWith(["a"])
  })

  test("ValidationError sur une sélection vide : aucune écriture", async () => {
    await expect(
      PropertyTypesServicesImpl.deleteMany({ ids: [] })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.deleteMany).not.toHaveBeenCalled()
  })
})

describe("seedDefaults", () => {
  test("table jamais remplie : crée les dix types de la V1, dans l'ordre, positions 1 à 10", async () => {
    read.hasAny.mockResolvedValue(false)
    write.createMany.mockImplementation(async (data) =>
      data.map((item, index) => ({
        ...row,
        id: `type-${index}`,
        name: item.name,
        position: item.position,
        isVisible: item.isVisible ?? true,
      }))
    )

    const created = await PropertyTypesServicesImpl.seedDefaults()

    expect(write.createMany).toHaveBeenCalledTimes(1)
    const [data] = write.createMany.mock.calls[0]
    expect(data.map(({ name }) => name)).toEqual([
      "Appartement",
      "Garage",
      "Décorations Proposées",
      "Entrepot",
      "Sous sol",
      "Prestige Sud",
      "Prestige Nord",
      "Maisons Grapeseed",
      "Maisons Ouvertes Sud",
      "Bureau",
    ])
    expect(data.map(({ position }) => position)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ])
    expect(data.every(({ isVisible }) => isVisible === true)).toBe(true)
    expect(created).toHaveLength(10)
  })

  test("idempotent : table déjà remplie (même vidée par suppression douce), ne touche à rien", async () => {
    read.hasAny.mockResolvedValue(true)
    expect(await PropertyTypesServicesImpl.seedDefaults()).toEqual([])
    expect(write.createMany).not.toHaveBeenCalled()
  })

  test("tourne sans session : aucun contrôle de permission", async () => {
    read.hasAny.mockResolvedValue(true)
    await PropertyTypesServicesImpl.seedDefaults()
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })
})
