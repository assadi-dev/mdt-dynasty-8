// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { Conflict, NotFound } from "@/core/http/http-errors"
import type { PropertyCategoriesSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import {
  ForbiddenError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import { PropertyCategoriesReadRepositoriesImpl } from "../repositories/read"
import { PropertyCategoriesWriteRepositoriesImpl } from "../repositories/write"
import { PropertyCategoriesServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  PropertyCategoriesReadRepositoriesImpl: {
    findById: vi.fn(),
    findByName: vi.fn(),
    findPage: vi.fn(),
    findVisible: vi.fn(),
    findAllNames: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  PropertyCategoriesWriteRepositoriesImpl: {
    create: vi.fn(),
    createMany: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    updateManyVisibility: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const read = vi.mocked(PropertyCategoriesReadRepositoriesImpl)
const write = vi.mocked(PropertyCategoriesWriteRepositoriesImpl)

const row: PropertyCategoriesSqlInfer = {
  id: "cat-id",
  name: "Luxe",
  isVisible: true,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T09:00:00Z"),
  deletedAt: null,
}

const propertyCategory = {
  id: "cat-id",
  name: "Luxe",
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
    "property-category:read",
    () => PropertyCategoriesServicesImpl.getById("cat-id"),
  ],
  [
    "collections",
    "property-category:read",
    () => PropertyCategoriesServicesImpl.collections(),
  ],
  [
    "create",
    "property-category:create",
    () => PropertyCategoriesServicesImpl.create({ name: "Luxe" }),
  ],
  [
    "update",
    "property-category:update",
    () => PropertyCategoriesServicesImpl.update("cat-id", { name: "Luxe" }),
  ],
  [
    "delete",
    "property-category:delete",
    () => PropertyCategoriesServicesImpl.delete("cat-id"),
  ],
  [
    "deleteMany",
    "property-category:delete",
    () => PropertyCategoriesServicesImpl.deleteMany({ ids: ["cat-id"] }),
  ],
  [
    "setVisibilityMany",
    "property-category:update",
    () =>
      PropertyCategoriesServicesImpl.setVisibilityMany({
        ids: ["cat-id"],
        isVisible: false,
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

// Seule lecture publique de la feature : le filtre « Catégorie » de la Galerie du catalogue.
describe("visible", () => {
  test("est publique : aucune session ni permission n'est lue", async () => {
    read.findVisible.mockResolvedValue([row])
    await PropertyCategoriesServicesImpl.visible()
    expect(accounts.requirePermission).not.toHaveBeenCalled()
    expect(read.findVisible).toHaveBeenCalledTimes(1)
  })

  test("ne rend que l'identifiant et le nom, dans l'ordre du repository", async () => {
    read.findVisible.mockResolvedValue([
      row,
      { ...row, id: "autre-id", name: "Prestige" },
    ])
    expect(await PropertyCategoriesServicesImpl.visible()).toEqual([
      { id: "cat-id", name: "Luxe" },
      { id: "autre-id", name: "Prestige" },
    ])
  })

  test("aucune catégorie visible : une liste vide", async () => {
    read.findVisible.mockResolvedValue([])
    expect(await PropertyCategoriesServicesImpl.visible()).toEqual([])
  })
})

describe("getById", () => {
  test("renvoie la catégorie", async () => {
    read.findById.mockResolvedValue(row)
    expect(await PropertyCategoriesServicesImpl.getById("cat-id")).toEqual(
      propertyCategory
    )
    expect(read.findById).toHaveBeenCalledWith("cat-id")
  })

  test("NotFound si la catégorie n'existe pas ou est supprimée", async () => {
    read.findById.mockResolvedValue(null)
    await expect(
      PropertyCategoriesServicesImpl.getById("nope")
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("ValidationError sur un identifiant vide : aucune lecture", async () => {
    await expect(
      PropertyCategoriesServicesImpl.getById(" ")
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findById).not.toHaveBeenCalled()
  })
})

describe("collections", () => {
  test("sans argument : première page, défauts transmis au repository", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 1, totalPage: 1 })
    const page = await PropertyCategoriesServicesImpl.collections()
    expect(read.findPage).toHaveBeenCalledWith({
      page: 1,
      pageSize: 25,
      orderDirection: "desc",
      orderBy: "createdAt",
      search: "",
    })
    expect(page).toEqual({
      items: [propertyCategory],
      total: 1,
      page: 1,
      pageSize: 25,
      pageCount: 1,
    })
  })

  test("transmet la recherche et calcule le nombre de pages sur le total", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 41, totalPage: 3 })
    const page = await PropertyCategoriesServicesImpl.collections({
      search: " luxe ",
      page: 2,
      pageSize: 20,
    })
    expect(read.findPage).toHaveBeenCalledWith(
      expect.objectContaining({ search: "luxe", page: 2, pageSize: 20 })
    )
    expect(page).toMatchObject({ total: 41, page: 2, pageCount: 3 })
  })

  test("ValidationError sur une taille de page excessive : aucune lecture", async () => {
    await expect(
      PropertyCategoriesServicesImpl.collections({ pageSize: 1000 })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findPage).not.toHaveBeenCalled()
  })
})

describe("create", () => {
  test("crée la catégorie et la renvoie", async () => {
    read.findByName.mockResolvedValue(null)
    write.create.mockResolvedValue(row)
    const created = await PropertyCategoriesServicesImpl.create({
      name: " Luxe ",
    })
    expect(read.findByName).toHaveBeenCalledWith("Luxe")
    expect(write.create).toHaveBeenCalledWith({
      name: "Luxe",
      isVisible: true,
    })
    expect(created).toEqual(propertyCategory)
  })

  test("transmet la visibilité demandée", async () => {
    read.findByName.mockResolvedValue(null)
    write.create.mockResolvedValue({ ...row, isVisible: false })
    const created = await PropertyCategoriesServicesImpl.create({
      name: "Luxe",
      isVisible: false,
    })
    expect(write.create).toHaveBeenCalledWith({
      name: "Luxe",
      isVisible: false,
    })
    expect(created.isVisible).toBe(false)
  })

  test("Conflict si une autre catégorie porte déjà ce nom : aucune écriture", async () => {
    read.findByName.mockResolvedValue(row)
    await expect(
      PropertyCategoriesServicesImpl.create({ name: "luxe" })
    ).rejects.toBeInstanceOf(Conflict)
    expect(write.create).not.toHaveBeenCalled()
  })

  test("ValidationError : ni lecture ni écriture", async () => {
    await expect(
      PropertyCategoriesServicesImpl.create({ name: "" })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findByName).not.toHaveBeenCalled()
    expect(write.create).not.toHaveBeenCalled()
  })
})

describe("update", () => {
  test("renomme la catégorie", async () => {
    read.findByName.mockResolvedValue(null)
    write.update.mockResolvedValue({ ...row, name: "Standard" })
    const updated = await PropertyCategoriesServicesImpl.update("cat-id", {
      name: "Standard",
    })
    expect(write.update).toHaveBeenCalledWith("cat-id", { name: "Standard" })
    expect(updated.name).toBe("Standard")
  })

  test("garder son propre nom (casse changée) n'est pas un conflit", async () => {
    read.findByName.mockResolvedValue(row)
    write.update.mockResolvedValue({ ...row, name: "LUXE" })
    await PropertyCategoriesServicesImpl.update("cat-id", { name: "LUXE" })
    expect(write.update).toHaveBeenCalledWith("cat-id", { name: "LUXE" })
  })

  test("Conflict si le nouveau nom est celui d'une autre catégorie : aucune écriture", async () => {
    read.findByName.mockResolvedValue({ ...row, id: "other-id" })
    await expect(
      PropertyCategoriesServicesImpl.update("cat-id", { name: "Standard" })
    ).rejects.toBeInstanceOf(Conflict)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("NotFound si la catégorie n'existe pas ou est supprimée", async () => {
    read.findByName.mockResolvedValue(null)
    write.update.mockResolvedValue(null)
    await expect(
      PropertyCategoriesServicesImpl.update("nope", { name: "Luxe" })
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("ValidationError sur une modification vide ou un identifiant vide : aucune écriture", async () => {
    await expect(
      PropertyCategoriesServicesImpl.update("cat-id", {})
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      PropertyCategoriesServicesImpl.update(" ", { name: "Luxe" })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.update).not.toHaveBeenCalled()
  })
})

describe("delete", () => {
  test("supprime la catégorie", async () => {
    write.delete.mockResolvedValue(true)
    await expect(
      PropertyCategoriesServicesImpl.delete("cat-id")
    ).resolves.toBeUndefined()
    expect(write.delete).toHaveBeenCalledWith("cat-id")
  })

  test("NotFound si la catégorie n'existe pas ou est déjà supprimée", async () => {
    write.delete.mockResolvedValue(false)
    await expect(
      PropertyCategoriesServicesImpl.delete("nope")
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("ValidationError sur un identifiant vide : aucune écriture", async () => {
    await expect(
      PropertyCategoriesServicesImpl.delete("")
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.delete).not.toHaveBeenCalled()
  })
})

describe("deleteMany", () => {
  test("résultat catégorie par catégorie : les supprimées en success, les autres en fail avec leur raison", async () => {
    write.deleteMany.mockResolvedValue(["a", "b"])
    expect(
      await PropertyCategoriesServicesImpl.deleteMany({
        ids: ["a", "inconnue", "b"],
      })
    ).toEqual({
      success: ["a", "b"],
      fail: [{ id: "inconnue", reason: "Catégorie de bien introuvable." }],
    })
    expect(write.deleteMany).toHaveBeenCalledWith(["a", "inconnue", "b"])
  })

  test("les deux listes gardent l'ordre de la demande, quel que soit l'ordre de la base", async () => {
    write.deleteMany.mockResolvedValue(["c", "a"])
    const result = await PropertyCategoriesServicesImpl.deleteMany({
      ids: ["a", "b", "c", "d"],
    })
    expect(result.success).toEqual(["a", "c"])
    expect(result.fail.map(({ id }) => id)).toEqual(["b", "d"])
  })

  test("aucune catégorie trouvée : tout en fail, sans erreur", async () => {
    write.deleteMany.mockResolvedValue([])
    const result = await PropertyCategoriesServicesImpl.deleteMany({
      ids: ["a", "b"],
    })
    expect(result.success).toEqual([])
    expect(result.fail).toHaveLength(2)
  })

  test("un identifiant en double n'est transmis qu'une fois", async () => {
    write.deleteMany.mockResolvedValue(["a"])
    await PropertyCategoriesServicesImpl.deleteMany({ ids: ["a", "a"] })
    expect(write.deleteMany).toHaveBeenCalledWith(["a"])
  })

  test("ValidationError sur une sélection vide : aucune écriture", async () => {
    await expect(
      PropertyCategoriesServicesImpl.deleteMany({ ids: [] })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.deleteMany).not.toHaveBeenCalled()
  })
})

describe("update : visibilité", () => {
  test("la visibilité seule se modifie, sans toucher au nom ni vérifier son unicité", async () => {
    write.update.mockResolvedValue({ ...row, isVisible: false })
    const updated = await PropertyCategoriesServicesImpl.update("cat-id", {
      isVisible: false,
    })
    expect(write.update).toHaveBeenCalledWith("cat-id", { isVisible: false })
    expect(read.findByName).not.toHaveBeenCalled()
    expect(updated.isVisible).toBe(false)
  })
})

describe("setVisibilityMany", () => {
  test("résultat catégorie par catégorie : les mises à jour en success, les autres en fail avec leur raison", async () => {
    write.updateManyVisibility.mockResolvedValue(["a", "b"])
    expect(
      await PropertyCategoriesServicesImpl.setVisibilityMany({
        ids: ["a", "inconnue", "b"],
        isVisible: false,
      })
    ).toEqual({
      success: ["a", "b"],
      fail: [{ id: "inconnue", reason: "Catégorie de bien introuvable." }],
    })
    expect(write.updateManyVisibility).toHaveBeenCalledWith(
      ["a", "inconnue", "b"],
      false
    )
  })

  test("rend visible comme masque : la valeur demandée part telle quelle", async () => {
    write.updateManyVisibility.mockResolvedValue(["a"])
    await PropertyCategoriesServicesImpl.setVisibilityMany({
      ids: ["a"],
      isVisible: true,
    })
    expect(write.updateManyVisibility).toHaveBeenCalledWith(["a"], true)
  })

  test("les deux listes gardent l'ordre de la demande, quel que soit l'ordre de la base", async () => {
    write.updateManyVisibility.mockResolvedValue(["c", "a"])
    const result = await PropertyCategoriesServicesImpl.setVisibilityMany({
      ids: ["a", "b", "c", "d"],
      isVisible: true,
    })
    expect(result.success).toEqual(["a", "c"])
    expect(result.fail.map(({ id }) => id)).toEqual(["b", "d"])
  })

  test("un identifiant en double n'est transmis qu'une fois", async () => {
    write.updateManyVisibility.mockResolvedValue(["a"])
    await PropertyCategoriesServicesImpl.setVisibilityMany({
      ids: ["a", "a"],
      isVisible: false,
    })
    expect(write.updateManyVisibility).toHaveBeenCalledWith(["a"], false)
  })

  test("ValidationError sans sélection ou sans valeur : aucune écriture", async () => {
    await expect(
      PropertyCategoriesServicesImpl.setVisibilityMany({
        ids: [],
        isVisible: true,
      })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      PropertyCategoriesServicesImpl.setVisibilityMany({
        ids: ["a"],
      } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.updateManyVisibility).not.toHaveBeenCalled()
  })
})

describe("seedDefaults", () => {
  const file = [
    { name: "Garage", is_visible: true },
    { name: "Bureau", is_visible: false },
    { name: "Appartement" },
  ]
  const createdRows = async (data: { name: string; isVisible?: boolean }[]) =>
    data.map((item, index) => ({
      ...row,
      id: `cat-${index}`,
      name: item.name,
      isVisible: item.isVisible ?? true,
    }))

  test("table vide : crée une catégorie par entrée du fichier, dans l'ordre, sans permission", async () => {
    read.findAllNames.mockResolvedValue([])
    write.createMany.mockImplementation(createdRows)

    const created = await PropertyCategoriesServicesImpl.seedDefaults(file)

    // Le seed tourne sans session : aucune permission demandée.
    expect(accounts.requirePermission).not.toHaveBeenCalled()
    expect(write.createMany).toHaveBeenCalledTimes(1)
    expect(write.createMany).toHaveBeenCalledWith([
      { name: "Garage", isVisible: true },
      { name: "Bureau", isVisible: false },
      // `is_visible` absent : visible.
      { name: "Appartement", isVisible: true },
    ])
    expect(created.map(({ name, isVisible }) => [name, isVisible])).toEqual([
      ["Garage", true],
      ["Bureau", false],
      ["Appartement", true],
    ])
  })

  test("table déjà remplie : ne crée que les noms absents, casse ignorée, sans toucher aux autres", async () => {
    read.findAllNames.mockResolvedValue(["suite", "garage"])
    write.createMany.mockImplementation(createdRows)

    const created = await PropertyCategoriesServicesImpl.seedDefaults(file)

    expect(write.createMany).toHaveBeenCalledTimes(1)
    expect(write.createMany).toHaveBeenCalledWith([
      { name: "Bureau", isVisible: false },
      { name: "Appartement", isVisible: true },
    ])
    expect(created.map(({ name }) => name)).toEqual(["Bureau", "Appartement"])
    // Rien n'est modifié, rendu visible ni supprimé parmi les catégories existantes.
    expect(write.update).not.toHaveBeenCalled()
    expect(write.updateManyVisibility).not.toHaveBeenCalled()
    expect(write.delete).not.toHaveBeenCalled()
    expect(write.deleteMany).not.toHaveBeenCalled()
  })

  test("idempotent : tous les noms existent déjà (supprimées comprises), rien n'est écrit", async () => {
    // `findAllNames` rend aussi les catégories supprimées : une catégorie supprimée exprès n'est pas ressuscitée.
    read.findAllNames.mockResolvedValue(["Garage", "BUREAU", "Appartement"])
    expect(await PropertyCategoriesServicesImpl.seedDefaults(file)).toEqual([])
    expect(write.createMany).not.toHaveBeenCalled()
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })

  test("un nom en double (casse ignorée) n'est créé qu'une fois : le premier gagne", async () => {
    read.findAllNames.mockResolvedValue([])
    write.createMany.mockResolvedValue([])
    await PropertyCategoriesServicesImpl.seedDefaults([
      { name: "Garage", is_visible: false },
      { name: "garage", is_visible: true },
      { name: "Bureau" },
    ])
    expect(write.createMany).toHaveBeenCalledWith([
      { name: "Garage", isVisible: false },
      { name: "Bureau", isVisible: true },
    ])
  })

  test("ValidationError sur un fichier mal formé ou vide : aucune lecture ni écriture", async () => {
    for (const bad of [
      [],
      [{ name: "" }],
      [{ nom: "Garage" }],
      [{ name: "Garage", is_visible: "oui" }],
      { name: "Garage" },
    ]) {
      await expect(
        PropertyCategoriesServicesImpl.seedDefaults(bad as never)
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(read.findAllNames).not.toHaveBeenCalled()
    expect(write.createMany).not.toHaveBeenCalled()
  })
})
