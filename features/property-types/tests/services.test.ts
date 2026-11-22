// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { Conflict, NotFound } from "@/core/http/http-errors"
import type { PropertyTypesSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { AuditServicesImpl } from "@/features/audit/services"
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
vi.mock("../repositories/read", () => ({
  PropertyTypesReadRepositoriesImpl: {
    findById: vi.fn(),
    findByIds: vi.fn(),
    findByName: vi.fn(),
    findPage: vi.fn(),
    findVisible: vi.fn(),
    findAllNames: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  PropertyTypesWriteRepositoriesImpl: {
    create: vi.fn(),
    createMany: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    updateManyVisibility: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const audit = vi.mocked(AuditServicesImpl)
const read = vi.mocked(PropertyTypesReadRepositoriesImpl)
const write = vi.mocked(PropertyTypesWriteRepositoriesImpl)

const row: PropertyTypesSqlInfer = {
  id: "type-id",
  name: "Prestige Sud",
  isVisible: true,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T09:00:00Z"),
  deletedAt: null,
}

const propertyType = {
  id: "type-id",
  name: "Prestige Sud",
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
  [
    "setVisibilityMany",
    "property-type:update",
    () =>
      PropertyTypesServicesImpl.setVisibilityMany({
        ids: ["type-id"],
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
      { ...row, id: "autre-id", name: "Garage" },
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

  test("transmet le tri par nom et le filtre de visibilité", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 41, totalPage: 3 })
    const page = await PropertyTypesServicesImpl.collections({
      search: " prestige ",
      isVisible: true,
      orderBy: "name",
      orderDirection: "asc",
      page: 2,
      pageSize: 20,
    })
    expect(read.findPage).toHaveBeenCalledWith(
      expect.objectContaining({
        search: "prestige",
        isVisible: true,
        orderBy: "name",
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
  test("crée le type, visible par défaut", async () => {
    read.findByName.mockResolvedValue(null)
    write.create.mockResolvedValue(row)
    const created = await PropertyTypesServicesImpl.create({
      name: " Prestige Sud ",
    })
    expect(read.findByName).toHaveBeenCalledWith("Prestige Sud")
    expect(write.create).toHaveBeenCalledWith({
      name: "Prestige Sud",
      isVisible: true,
    })
    expect(created).toEqual(propertyType)
  })

  test("transmet la visibilité demandée", async () => {
    read.findByName.mockResolvedValue(null)
    write.create.mockResolvedValue({ ...row, isVisible: false })
    await PropertyTypesServicesImpl.create({ name: "Hangar", isVisible: false })
    expect(write.create).toHaveBeenCalledWith({
      name: "Hangar",
      isVisible: false,
    })
  })

  test("une position envoyée est ignorée : la table n'en porte plus", async () => {
    read.findByName.mockResolvedValue(null)
    write.create.mockResolvedValue(row)
    await PropertyTypesServicesImpl.create({
      name: "Hangar",
      position: 3,
    } as never)
    expect(write.create).toHaveBeenCalledWith({
      name: "Hangar",
      isVisible: true,
    })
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
      PropertyTypesServicesImpl.update("nope", { isVisible: false })
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("ValidationError sur une modification vide ou un identifiant vide : aucune écriture", async () => {
    await expect(
      PropertyTypesServicesImpl.update("type-id", {})
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      PropertyTypesServicesImpl.update(" ", { isVisible: false })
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

describe("setVisibilityMany", () => {
  test("résultat type par type : les mis à jour en success, les autres en fail avec leur raison", async () => {
    write.updateManyVisibility.mockResolvedValue(["a", "b"])
    expect(
      await PropertyTypesServicesImpl.setVisibilityMany({
        ids: ["a", "inconnu", "b"],
        isVisible: false,
      })
    ).toEqual({
      success: ["a", "b"],
      fail: [{ id: "inconnu", reason: "Type de bien introuvable." }],
    })
    expect(write.updateManyVisibility).toHaveBeenCalledWith(
      ["a", "inconnu", "b"],
      false
    )
  })

  test("rend visible comme masque : la valeur demandée part telle quelle", async () => {
    write.updateManyVisibility.mockResolvedValue(["a"])
    await PropertyTypesServicesImpl.setVisibilityMany({
      ids: ["a"],
      isVisible: true,
    })
    expect(write.updateManyVisibility).toHaveBeenCalledWith(["a"], true)
  })

  test("les deux listes gardent l'ordre de la demande, quel que soit l'ordre de la base", async () => {
    write.updateManyVisibility.mockResolvedValue(["c", "a"])
    const result = await PropertyTypesServicesImpl.setVisibilityMany({
      ids: ["a", "b", "c", "d"],
      isVisible: true,
    })
    expect(result.success).toEqual(["a", "c"])
    expect(result.fail.map(({ id }) => id)).toEqual(["b", "d"])
  })

  test("un identifiant en double n'est transmis qu'une fois", async () => {
    write.updateManyVisibility.mockResolvedValue(["a"])
    await PropertyTypesServicesImpl.setVisibilityMany({
      ids: ["a", "a"],
      isVisible: false,
    })
    expect(write.updateManyVisibility).toHaveBeenCalledWith(["a"], false)
  })

  test("ValidationError sans sélection ou sans valeur : aucune écriture", async () => {
    await expect(
      PropertyTypesServicesImpl.setVisibilityMany({ ids: [], isVisible: true })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      PropertyTypesServicesImpl.setVisibilityMany({ ids: ["a"] } as never)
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
      id: `type-${index}`,
      name: item.name,
      isVisible: item.isVisible ?? true,
    }))

  test("table vide : crée un type par entrée du fichier, dans l'ordre, sans permission", async () => {
    read.findAllNames.mockResolvedValue([])
    write.createMany.mockImplementation(createdRows)

    const created = await PropertyTypesServicesImpl.seedDefaults(file)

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
    read.findAllNames.mockResolvedValue(["garage", "Maison"])
    write.createMany.mockImplementation(createdRows)

    const created = await PropertyTypesServicesImpl.seedDefaults(file)

    expect(write.createMany).toHaveBeenCalledTimes(1)
    expect(write.createMany).toHaveBeenCalledWith([
      { name: "Bureau", isVisible: false },
      { name: "Appartement", isVisible: true },
    ])
    expect(created.map(({ name }) => name)).toEqual(["Bureau", "Appartement"])
    // Rien n'est modifié, rendu visible ni supprimé parmi les types existants.
    expect(write.update).not.toHaveBeenCalled()
    expect(write.updateManyVisibility).not.toHaveBeenCalled()
    expect(write.delete).not.toHaveBeenCalled()
    expect(write.deleteMany).not.toHaveBeenCalled()
  })

  test("idempotent : tous les noms existent déjà (supprimés compris), rien n'est écrit", async () => {
    // `findAllNames` rend aussi les types supprimés : un type supprimé exprès n'est pas ressuscité.
    read.findAllNames.mockResolvedValue(["Garage", "BUREAU", "Appartement"])
    expect(await PropertyTypesServicesImpl.seedDefaults(file)).toEqual([])
    expect(write.createMany).not.toHaveBeenCalled()
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })

  test("un nom en double (casse ignorée) n'est créé qu'une fois : le premier gagne", async () => {
    read.findAllNames.mockResolvedValue([])
    write.createMany.mockResolvedValue([])
    await PropertyTypesServicesImpl.seedDefaults([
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
        PropertyTypesServicesImpl.seedDefaults(bad as never)
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(read.findAllNames).not.toHaveBeenCalled()
    expect(write.createMany).not.toHaveBeenCalled()
  })
})

describe("journal d'audit", () => {
  const hidden = { ...row, isVisible: false }

  beforeEach(() => {
    accounts.requirePermission.mockResolvedValue({
      employeeId: "emp-1",
    } as never)
    read.findByName.mockResolvedValue(null)
    read.findByIds.mockResolvedValue([])
  })

  test("création : la saisie (nom, visibilité), l'auteur et la cible", async () => {
    write.create.mockResolvedValue(row)
    await PropertyTypesServicesImpl.create({
      name: "Prestige Sud",
      isVisible: true,
    })
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "emp-1",
      action: "property-type.created",
      targetId: "type-id",
      targetLabel: "Prestige Sud",
      searchTerms: [],
      data: { input: { name: "Prestige Sud", isVisible: true } },
    })
  })

  test("modification : l'ancien et le nouveau nom, l'ancien reste cherchable", async () => {
    read.findByIds.mockResolvedValue([row])
    write.update.mockResolvedValue({ ...row, name: "Prestige Nord" })
    await PropertyTypesServicesImpl.update("type-id", { name: "Prestige Nord" })
    expect(read.findByIds).toHaveBeenCalledWith(["type-id"])
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "emp-1",
      action: "property-type.updated",
      targetId: "type-id",
      targetLabel: "Prestige Nord",
      searchTerms: ["Prestige Sud"],
      data: {
        changes: [{ field: "name", from: "Prestige Sud", to: "Prestige Nord" }],
      },
    })
  })

  test("masquer : le champ « visible » passe de vrai à faux", async () => {
    read.findByIds.mockResolvedValue([row])
    write.update.mockResolvedValue(hidden)
    await PropertyTypesServicesImpl.update("type-id", { isVisible: false })
    expect(audit.record.mock.calls[0][0].data?.changes).toEqual([
      { field: "isVisible", from: true, to: false },
    ])
  })

  test("aucune ligne quand rien ne change", async () => {
    read.findByIds.mockResolvedValue([row])
    write.update.mockResolvedValue(row)
    await PropertyTypesServicesImpl.update("type-id", { name: "Prestige Sud" })
    expect(write.update).toHaveBeenCalledTimes(1)
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("suppression : l'instantané, relu avant d'être supprimé", async () => {
    read.findByIds.mockResolvedValue([row])
    write.delete.mockImplementation(async () => {
      expect(read.findByIds).toHaveBeenCalledWith(["type-id"])
      return true
    })
    await PropertyTypesServicesImpl.delete("type-id")
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "emp-1",
      action: "property-type.deleted",
      targetId: "type-id",
      targetLabel: "Prestige Sud",
      searchTerms: [],
      data: { snapshot: { name: "Prestige Sud", isVisible: true } },
    })
  })

  test("suppression multiple : une ligne par élément réellement supprimé, en un lot, dans l'ordre de la demande", async () => {
    const other = { ...row, id: "b", name: "Prestige Nord" }
    read.findByIds.mockResolvedValue([other, row])
    write.deleteMany.mockResolvedValue(["b", "type-id"])
    await PropertyTypesServicesImpl.deleteMany({
      ids: ["type-id", "ghost", "b"],
    })
    expect(audit.record).not.toHaveBeenCalled()
    const [events] = vi.mocked(audit.recordMany).mock.calls[0]
    expect(events.map((event) => event.targetId)).toEqual(["type-id", "b"])
    expect(
      events.every((event) => event.action === "property-type.deleted")
    ).toBe(true)
  })

  test("visibilité de plusieurs : une ligne par élément dont l'état change, en un lot", async () => {
    // `b` est déjà masqué : il est « mis à jour » en base, rien ne change pour le journal.
    const already = { ...hidden, id: "b", name: "Prestige Nord" }
    read.findByIds.mockResolvedValue([row, already])
    write.updateManyVisibility.mockResolvedValue(["type-id", "b"])
    await PropertyTypesServicesImpl.setVisibilityMany({
      ids: ["type-id", "b", "ghost"],
      isVisible: false,
    })
    const [events] = vi.mocked(audit.recordMany).mock.calls[0]
    expect(events.map((event) => event.targetId)).toEqual(["type-id"])
    expect(events[0].action).toBe("property-type.updated")
    expect(events[0].data?.changes).toEqual([
      { field: "isVisible", from: true, to: false },
    ])
  })

  test("visibilité de plusieurs sans aucun changement : rien n'est écrit", async () => {
    read.findByIds.mockResolvedValue([row])
    write.updateManyVisibility.mockResolvedValue([])
    await PropertyTypesServicesImpl.setVisibilityMany({
      ids: ["type-id"],
      isVisible: false,
    })
    expect(audit.recordMany).not.toHaveBeenCalled()
  })

  test("un compte sans fiche employé : l'auteur est `null`", async () => {
    accounts.requirePermission.mockResolvedValue({ employeeId: null } as never)
    write.create.mockResolvedValue(row)
    await PropertyTypesServicesImpl.create({
      name: "Prestige Sud",
      isVisible: true,
    })
    expect(audit.record.mock.calls[0][0].authorId).toBeNull()
  })

  test("rien n'est écrit quand l'action est refusée (nom pris, introuvable)", async () => {
    read.findByName.mockResolvedValue(row)
    await expect(
      PropertyTypesServicesImpl.create({
        name: "Prestige Sud",
        isVisible: true,
      })
    ).rejects.toBeInstanceOf(Conflict)
    write.delete.mockResolvedValue(false)
    await expect(
      PropertyTypesServicesImpl.delete("type-id")
    ).rejects.toBeInstanceOf(NotFound)
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("une panne de lecture de l'avant ne fait pas échouer la suppression : la ligne manque", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    read.findByIds.mockRejectedValue(new Error("boom"))
    write.delete.mockResolvedValue(true)
    await expect(
      PropertyTypesServicesImpl.delete("type-id")
    ).resolves.toBeUndefined()
    expect(audit.record).not.toHaveBeenCalled()
    expect(error).toHaveBeenCalled()
    error.mockRestore()
  })

  test("le seed n'écrit rien dans le journal", async () => {
    read.findAllNames.mockResolvedValue([])
    write.createMany.mockResolvedValue([row])
    await PropertyTypesServicesImpl.seedDefaults([
      { name: "Prestige Sud", is_visible: true },
    ])
    expect(audit.record).not.toHaveBeenCalled()
    expect(audit.recordMany).not.toHaveBeenCalled()
  })
})
