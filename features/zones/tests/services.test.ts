// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { Conflict, NotFound } from "@/core/http/http-errors"
import type { ZonesSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { AuditServicesImpl } from "@/features/audit/services"
import {
  ForbiddenError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import { ZonesReadRepositoriesImpl } from "../repositories/read"
import { ZonesWriteRepositoriesImpl } from "../repositories/write"
import { ZonesServicesImpl } from "../services"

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
  ZonesReadRepositoriesImpl: {
    findById: vi.fn(),
    findByIds: vi.fn(),
    countEmployees: vi.fn(),
    findByName: vi.fn(),
    findPage: vi.fn(),
    countTransactionTypes: vi.fn(),
    findAllNames: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  ZonesWriteRepositoriesImpl: {
    create: vi.fn(),
    createMany: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const audit = vi.mocked(AuditServicesImpl)
const read = vi.mocked(ZonesReadRepositoriesImpl)
const write = vi.mocked(ZonesWriteRepositoriesImpl)

const row: ZonesSqlInfer = {
  id: "zone-id",
  name: "Vinewood",
  description: "Les collines",
  createdAt: new Date("2026-11-09T10:00:00Z"),
  updatedAt: new Date("2026-11-09T11:00:00Z"),
  deletedAt: null,
}

// Ce que le service rend : la ligne sans `deletedAt`.
const zone = {
  id: "zone-id",
  name: "Vinewood",
  description: "Les collines",
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
}

// Une zone de la liste : la ligne et le nombre de marges qui l'utilisent.
const listed = { ...row, transactionTypeCount: 0 }

beforeEach(() => {
  vi.resetAllMocks()
  accounts.requirePermission.mockResolvedValue({} as never)
  // Par défaut, aucune marge n'utilise de zone.
  read.countTransactionTypes.mockResolvedValue(new Map())
})

// Chaque méthode refuse avant de lire, d'écrire ou même de valider l'entrée.
describe.each([
  ["getById", "zone:read", () => ZonesServicesImpl.getById("zone-id")],
  ["collections", "zone:read", () => ZonesServicesImpl.collections()],
  ["create", "zone:create", () => ZonesServicesImpl.create({ name: "Port" })],
  [
    "update",
    "zone:update",
    () => ZonesServicesImpl.update("zone-id", { name: "Port" }),
  ],
  ["delete", "zone:delete", () => ZonesServicesImpl.delete("zone-id")],
  [
    "deleteMany",
    "zone:delete",
    () => ZonesServicesImpl.deleteMany({ ids: ["zone-id"] }),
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
  test("renvoie la zone, description comprise", async () => {
    read.findById.mockResolvedValue(row)
    expect(await ZonesServicesImpl.getById("zone-id")).toEqual(zone)
    expect(read.findById).toHaveBeenCalledWith("zone-id")
  })

  test("une zone sans description la renvoie à null", async () => {
    read.findById.mockResolvedValue({ ...row, description: null })
    expect((await ZonesServicesImpl.getById("zone-id")).description).toBeNull()
  })

  test("NotFound si la zone n'existe pas ou est supprimée", async () => {
    read.findById.mockResolvedValue(null)
    await expect(ZonesServicesImpl.getById("nope")).rejects.toBeInstanceOf(
      NotFound
    )
  })

  test("ValidationError sur un identifiant vide : aucune lecture", async () => {
    await expect(ZonesServicesImpl.getById(" ")).rejects.toBeInstanceOf(
      ValidationError
    )
    expect(read.findById).not.toHaveBeenCalled()
  })
})

describe("collections", () => {
  test("sans argument : première page, défauts transmis au repository", async () => {
    read.findPage.mockResolvedValue({ rows: [listed], total: 1, totalPage: 1 })
    const page = await ZonesServicesImpl.collections()
    expect(read.findPage).toHaveBeenCalledWith({
      page: 1,
      pageSize: 25,
      orderDirection: "desc",
      orderBy: "createdAt",
      search: "",
    })
    expect(page).toEqual({
      items: [{ ...zone, transactionTypeCount: 0 }],
      total: 1,
      page: 1,
      pageSize: 25,
      pageCount: 1,
    })
  })

  test("transmet la recherche et le tri, et calcule le nombre de pages sur le total", async () => {
    read.findPage.mockResolvedValue({ rows: [listed], total: 41, totalPage: 3 })
    const page = await ZonesServicesImpl.collections({
      search: " port ",
      orderBy: "name",
      orderDirection: "asc",
      page: 2,
      pageSize: 20,
    })
    expect(read.findPage).toHaveBeenCalledWith(
      expect.objectContaining({
        search: "port",
        orderBy: "name",
        orderDirection: "asc",
        page: 2,
        pageSize: 20,
      })
    )
    expect(page).toMatchObject({ total: 41, page: 2, pageCount: 3 })
  })

  test("chaque zone porte le nombre de marges qui l'utilisent", async () => {
    read.findPage.mockResolvedValue({
      rows: [
        { ...row, transactionTypeCount: 3 },
        { ...row, id: "autre", transactionTypeCount: 0 },
      ],
      total: 2,
      totalPage: 1,
    })
    const page = await ZonesServicesImpl.collections()
    expect(page.items.map((item) => item.transactionTypeCount)).toEqual([3, 0])
  })

  test("ValidationError sur une colonne de tri inconnue : aucune lecture", async () => {
    await expect(
      ZonesServicesImpl.collections({ orderBy: "description" as never })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findPage).not.toHaveBeenCalled()
  })
})

describe("create", () => {
  test("crée la zone avec le nom rogné et renvoie la ligne écrite", async () => {
    read.findByName.mockResolvedValue(null)
    write.create.mockResolvedValue(row)
    expect(
      await ZonesServicesImpl.create({
        name: "  Vinewood ",
        description: "Les collines",
      })
    ).toEqual(zone)
    expect(read.findByName).toHaveBeenCalledWith("Vinewood")
    expect(write.create).toHaveBeenCalledWith({
      name: "Vinewood",
      description: "Les collines",
    })
  })

  test("sans description : rien n'est écrit pour ce champ (null en base)", async () => {
    read.findByName.mockResolvedValue(null)
    write.create.mockResolvedValue({ ...row, description: null })
    await ZonesServicesImpl.create({ name: "Port" })
    expect(write.create).toHaveBeenCalledWith({ name: "Port" })
  })

  test("une description vide ou faite d'espaces est rangée en null", async () => {
    read.findByName.mockResolvedValue(null)
    write.create.mockResolvedValue({ ...row, description: null })
    await ZonesServicesImpl.create({ name: "Port", description: "   " })
    expect(write.create).toHaveBeenCalledWith({
      name: "Port",
      description: null,
    })
  })

  test("Conflict si le nom est déjà pris : rien n'est écrit", async () => {
    read.findByName.mockResolvedValue(row)
    await expect(
      ZonesServicesImpl.create({ name: "vinewood" })
    ).rejects.toBeInstanceOf(Conflict)
    expect(write.create).not.toHaveBeenCalled()
  })

  test("ValidationError sur un nom vide : ni lecture ni écriture", async () => {
    await expect(
      ZonesServicesImpl.create({ name: " " })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findByName).not.toHaveBeenCalled()
    expect(write.create).not.toHaveBeenCalled()
  })
})

describe("update", () => {
  test("modifie la zone et renvoie la ligne écrite", async () => {
    read.findByName.mockResolvedValue(null)
    write.update.mockResolvedValue({ ...row, name: "Port" })
    expect(
      await ZonesServicesImpl.update("zone-id", { name: " Port " })
    ).toEqual({ ...zone, name: "Port" })
    expect(write.update).toHaveBeenCalledWith("zone-id", { name: "Port" })
  })

  test("garder son propre nom n'est pas un conflit", async () => {
    read.findByName.mockResolvedValue(row)
    write.update.mockResolvedValue(row)
    await ZonesServicesImpl.update("zone-id", { name: "VINEWOOD" })
    expect(write.update).toHaveBeenCalledWith("zone-id", { name: "VINEWOOD" })
  })

  test("Conflict si le nom est celui d'une autre zone : rien n'est écrit", async () => {
    read.findByName.mockResolvedValue({ ...row, id: "other-id" })
    await expect(
      ZonesServicesImpl.update("zone-id", { name: "Vinewood" })
    ).rejects.toBeInstanceOf(Conflict)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("sans nom dans la modification : aucune vérification d'unicité", async () => {
    write.update.mockResolvedValue({ ...row, description: "Autre" })
    await ZonesServicesImpl.update("zone-id", { description: "Autre" })
    expect(read.findByName).not.toHaveBeenCalled()
  })

  test("`description: null` ou vide efface la description", async () => {
    write.update.mockResolvedValue({ ...row, description: null })
    await ZonesServicesImpl.update("zone-id", { description: null })
    expect(write.update).toHaveBeenLastCalledWith("zone-id", {
      description: null,
    })
    await ZonesServicesImpl.update("zone-id", { description: "  " })
    expect(write.update).toHaveBeenLastCalledWith("zone-id", {
      description: null,
    })
  })

  test("NotFound si la zone n'existe pas ou est supprimée", async () => {
    read.findByName.mockResolvedValue(null)
    write.update.mockResolvedValue(null)
    await expect(
      ZonesServicesImpl.update("nope", { name: "Port" })
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("ValidationError sur une modification vide ou un identifiant vide : aucune écriture", async () => {
    await expect(
      ZonesServicesImpl.update("zone-id", {})
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      ZonesServicesImpl.update(" ", { name: "Port" })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.update).not.toHaveBeenCalled()
  })
})

describe("delete", () => {
  test("supprime la zone", async () => {
    write.delete.mockResolvedValue(true)
    await expect(ZonesServicesImpl.delete("zone-id")).resolves.toBeUndefined()
    expect(write.delete).toHaveBeenCalledWith("zone-id")
  })

  test("NotFound si la zone n'existe pas ou est déjà supprimée", async () => {
    write.delete.mockResolvedValue(false)
    await expect(ZonesServicesImpl.delete("nope")).rejects.toBeInstanceOf(
      NotFound
    )
  })

  test("une marge utilise la zone : Conflict avec le nombre de marges, rien n'est supprimé", async () => {
    read.countTransactionTypes.mockResolvedValue(new Map([["zone-id", 2]]))
    const error = await ZonesServicesImpl.delete("zone-id").catch(
      (caught) => caught
    )
    expect(error).toBeInstanceOf(Conflict)
    expect(error.message).toBe(
      "Ce secteur est utilisé par 2 marges. Retirez-le d'abord de ces marges."
    )
    expect(write.delete).not.toHaveBeenCalled()
  })

  test("une seule marge : le message est au singulier", async () => {
    read.countTransactionTypes.mockResolvedValue(new Map([["zone-id", 1]]))
    await expect(ZonesServicesImpl.delete("zone-id")).rejects.toThrow(
      "Ce secteur est utilisé par 1 marge. Retirez-le d'abord de cette marge."
    )
  })

  test("sans marge : la suppression est demandée (elle retire aussi la zone des employés, côté repository)", async () => {
    write.delete.mockResolvedValue(true)
    await ZonesServicesImpl.delete("zone-id")
    expect(read.countTransactionTypes).toHaveBeenCalledWith(["zone-id"])
    expect(write.delete).toHaveBeenCalledWith("zone-id")
  })

  test("ValidationError sur un identifiant vide : aucune écriture", async () => {
    await expect(ZonesServicesImpl.delete(" ")).rejects.toBeInstanceOf(
      ValidationError
    )
    expect(write.delete).not.toHaveBeenCalled()
  })
})

describe("deleteMany", () => {
  test("tout réussi : success dans l'ordre de la demande, fail vide", async () => {
    write.deleteMany.mockResolvedValue(["b", "a"])
    expect(await ZonesServicesImpl.deleteMany({ ids: ["a", "b"] })).toEqual({
      success: ["a", "b"],
      fail: [],
    })
    expect(write.deleteMany).toHaveBeenCalledWith(["a", "b"])
  })

  test("un id inconnu ou déjà supprimé est en fail, sans faire échouer les autres", async () => {
    write.deleteMany.mockResolvedValue(["a"])
    expect(await ZonesServicesImpl.deleteMany({ ids: ["a", "ghost"] })).toEqual(
      {
        success: ["a"],
        fail: [{ id: "ghost", reason: "Zone introuvable." }],
      }
    )
  })

  test("une zone utilisée par une marge est en fail avec sa raison, et n'est pas envoyée à la suppression ; les autres sont supprimées", async () => {
    read.countTransactionTypes.mockResolvedValue(
      new Map([
        ["b", 1],
        ["c", 3],
      ])
    )
    write.deleteMany.mockResolvedValue(["a"])
    const result = await ZonesServicesImpl.deleteMany({
      ids: ["a", "b", "c", "ghost"],
    })
    expect(write.deleteMany).toHaveBeenCalledWith(["a", "ghost"])
    expect(result).toEqual({
      success: ["a"],
      fail: [
        {
          id: "b",
          reason:
            "Ce secteur est utilisé par 1 marge. Retirez-le d'abord de cette marge.",
        },
        {
          id: "c",
          reason:
            "Ce secteur est utilisé par 3 marges. Retirez-le d'abord de ces marges.",
        },
        { id: "ghost", reason: "Zone introuvable." },
      ],
    })
  })

  test("toutes les zones sont utilisées : aucune écriture, tout en fail (réponse normale)", async () => {
    read.countTransactionTypes.mockResolvedValue(
      new Map([
        ["a", 1],
        ["b", 2],
      ])
    )
    const result = await ZonesServicesImpl.deleteMany({ ids: ["a", "b"] })
    expect(write.deleteMany).not.toHaveBeenCalled()
    expect(result.success).toEqual([])
    expect(result.fail.map((item) => item.id)).toEqual(["a", "b"])
  })

  test("rien de supprimé : réponse normale, tout en fail", async () => {
    write.deleteMany.mockResolvedValue([])
    const result = await ZonesServicesImpl.deleteMany({ ids: ["x", "y"] })
    expect(result.success).toEqual([])
    expect(result.fail.map((item) => item.id)).toEqual(["x", "y"])
  })

  test("un id coché deux fois ne compte qu'une fois", async () => {
    write.deleteMany.mockResolvedValue(["a"])
    await ZonesServicesImpl.deleteMany({ ids: ["a", "a"] })
    expect(write.deleteMany).toHaveBeenCalledWith(["a"])
  })

  test("ValidationError sur une sélection vide : aucune écriture", async () => {
    await expect(
      ZonesServicesImpl.deleteMany({ ids: [] })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.deleteMany).not.toHaveBeenCalled()
  })
})

describe("seedDefaults", () => {
  const file = [
    { name: "Nord" },
    { name: "Sud", description: "Le sud de Los Santos" },
  ]
  // Ce que le repository rendrait pour les lignes écrites.
  const createdRows = async (
    data: { name: string; description?: string | null }[]
  ) =>
    data.map((item, index) => ({
      ...row,
      id: `zone-${index}`,
      name: item.name,
      description: item.description ?? null,
    }))

  test("table vide : crée une zone par entrée du fichier, dans l'ordre, sans permission", async () => {
    read.findAllNames.mockResolvedValue([])
    write.createMany.mockImplementation(createdRows)

    const created = await ZonesServicesImpl.seedDefaults(file)

    // Le seed tourne sans session : aucune permission demandée.
    expect(accounts.requirePermission).not.toHaveBeenCalled()
    expect(write.createMany).toHaveBeenCalledTimes(1)
    expect(write.createMany).toHaveBeenCalledWith([
      { name: "Nord" },
      { name: "Sud", description: "Le sud de Los Santos" },
    ])
    expect(created.map(({ name, description }) => [name, description])).toEqual(
      [
        ["Nord", null],
        ["Sud", "Le sud de Los Santos"],
      ]
    )
  })

  test("table déjà remplie : ne crée que les noms absents, casse ignorée, sans toucher aux autres", async () => {
    read.findAllNames.mockResolvedValue(["nord", "Port"])
    write.createMany.mockImplementation(createdRows)

    const created = await ZonesServicesImpl.seedDefaults(file)

    expect(write.createMany).toHaveBeenCalledTimes(1)
    expect(write.createMany).toHaveBeenCalledWith([
      { name: "Sud", description: "Le sud de Los Santos" },
    ])
    expect(created.map(({ name }) => name)).toEqual(["Sud"])
    // Rien n'est modifié ni supprimé parmi les zones existantes.
    expect(write.update).not.toHaveBeenCalled()
    expect(write.delete).not.toHaveBeenCalled()
    expect(write.deleteMany).not.toHaveBeenCalled()
  })

  test("idempotent : tous les noms existent déjà (supprimées comprises), rien n'est écrit", async () => {
    // `findAllNames` rend aussi les zones supprimées : une zone supprimée exprès n'est pas ressuscitée.
    read.findAllNames.mockResolvedValue(["Nord", "SUD"])
    expect(await ZonesServicesImpl.seedDefaults(file)).toEqual([])
    expect(write.createMany).not.toHaveBeenCalled()
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })

  test("un nom en double (casse ignorée) n'est créé qu'une fois : le premier gagne", async () => {
    read.findAllNames.mockResolvedValue([])
    write.createMany.mockResolvedValue([])
    await ZonesServicesImpl.seedDefaults([
      { name: "Nord", description: "Premier" },
      { name: "nord", description: "Second" },
      { name: "Sud" },
    ])
    expect(write.createMany).toHaveBeenCalledWith([
      { name: "Nord", description: "Premier" },
      { name: "Sud" },
    ])
  })

  test("une description vide du fichier est rangée en null", async () => {
    read.findAllNames.mockResolvedValue([])
    write.createMany.mockResolvedValue([])
    await ZonesServicesImpl.seedDefaults([{ name: "Nord", description: "  " }])
    expect(write.createMany).toHaveBeenCalledWith([
      { name: "Nord", description: null },
    ])
  })

  test("ValidationError sur un fichier mal formé ou vide : aucune lecture ni écriture", async () => {
    for (const bad of [
      [],
      [{ name: "" }],
      [{ nom: "Nord" }],
      [{ name: "Nord", description: 12 }],
      { name: "Nord" },
    ]) {
      await expect(
        ZonesServicesImpl.seedDefaults(bad as never)
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(read.findAllNames).not.toHaveBeenCalled()
    expect(write.createMany).not.toHaveBeenCalled()
  })
})

describe("journal d'audit", () => {
  beforeEach(() => {
    accounts.requirePermission.mockResolvedValue({
      employeeId: "emp-1",
    } as never)
    read.findByName.mockResolvedValue(null)
    read.countEmployees.mockResolvedValue(new Map())
  })

  test("création : la saisie (nom, description), l'auteur et la cible", async () => {
    write.create.mockResolvedValue(row)
    await ZonesServicesImpl.create({
      name: "Vinewood",
      description: "Les collines",
    })
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "emp-1",
      action: "zone.created",
      targetId: "zone-id",
      targetLabel: "Vinewood",
      searchTerms: [],
      data: { input: { name: "Vinewood", description: "Les collines" } },
    })
  })

  test("création sans description : la saisie ne la porte pas", async () => {
    write.create.mockResolvedValue({ ...row, description: null })
    await ZonesServicesImpl.create({ name: "Vinewood" })
    expect(audit.record.mock.calls[0][0].data).toEqual({
      input: { name: "Vinewood" },
    })
  })

  test("modification : l'ancien et le nouveau nom, l'ancien reste cherchable", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue({ ...row, name: "Port" })
    await ZonesServicesImpl.update("zone-id", { name: "Port" })
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "emp-1",
      action: "zone.updated",
      targetId: "zone-id",
      targetLabel: "Port",
      searchTerms: ["Vinewood"],
      data: { changes: [{ field: "name", from: "Vinewood", to: "Port" }] },
    })
  })

  test("modification de la description, effacée : ancienne valeur, puis `null`", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue({ ...row, description: null })
    await ZonesServicesImpl.update("zone-id", { description: null })
    expect(audit.record.mock.calls[0][0].data?.changes).toEqual([
      { field: "description", from: "Les collines", to: null },
    ])
  })

  test("aucune ligne quand rien ne change (mêmes valeurs renvoyées)", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue(row)
    await ZonesServicesImpl.update("zone-id", {
      name: "Vinewood",
      description: "Les collines",
    })
    expect(write.update).toHaveBeenCalledTimes(1)
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("suppression : l'instantané et le nombre d'employés désaffectés ; la zone est lue avant d'être supprimée", async () => {
    read.findByIds.mockResolvedValue([row])
    read.countEmployees.mockResolvedValue(new Map([["zone-id", 3]]))
    write.delete.mockImplementation(async () => {
      // Au moment de l'écriture, l'avant est déjà lu.
      expect(read.findByIds).toHaveBeenCalledWith(["zone-id"])
      return true
    })
    await ZonesServicesImpl.delete("zone-id")
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "emp-1",
      action: "zone.deleted",
      targetId: "zone-id",
      targetLabel: "Vinewood",
      searchTerms: [],
      data: {
        snapshot: { name: "Vinewood", description: "Les collines" },
        context: { employeeCount: 3 },
      },
    })
  })

  test("suppression d'une zone sans employé : pas de contexte", async () => {
    read.findByIds.mockResolvedValue([row])
    write.delete.mockResolvedValue(true)
    await ZonesServicesImpl.delete("zone-id")
    expect(audit.record.mock.calls[0][0].data).toEqual({
      snapshot: { name: "Vinewood", description: "Les collines" },
    })
  })

  test("suppression multiple : une ligne par zone réellement supprimée, en un lot, dans l'ordre de la demande", async () => {
    const other = { ...row, id: "b", name: "Port", description: null }
    // `c` est retenue par une marge, `ghost` n'existe pas : ni l'une ni l'autre n'est journalisée.
    read.countTransactionTypes.mockResolvedValue(new Map([["c", 1]]))
    read.findByIds.mockResolvedValue([other, row])
    read.countEmployees.mockResolvedValue(new Map([["b", 2]]))
    write.deleteMany.mockResolvedValue(["b", "zone-id"])
    await ZonesServicesImpl.deleteMany({ ids: ["zone-id", "c", "b", "ghost"] })

    expect(read.findByIds).toHaveBeenCalledWith(["zone-id", "b", "ghost"])
    expect(audit.record).not.toHaveBeenCalled()
    const [events] = vi.mocked(audit.recordMany).mock.calls[0]
    expect(events.map((event) => [event.targetId, event.action])).toEqual([
      ["zone-id", "zone.deleted"],
      ["b", "zone.deleted"],
    ])
    expect(events[1].data).toEqual({
      snapshot: { name: "Port" },
      context: { employeeCount: 2 },
    })
    expect(events.every((event) => event.authorId === "emp-1")).toBe(true)
  })

  test("suppression multiple sans aucune zone supprimée : rien n'est écrit", async () => {
    read.countTransactionTypes.mockResolvedValue(new Map([["a", 1]]))
    await ZonesServicesImpl.deleteMany({ ids: ["a"] })
    expect(audit.recordMany).not.toHaveBeenCalled()
  })

  test("un compte sans fiche employé : l'auteur est `null`", async () => {
    accounts.requirePermission.mockResolvedValue({ employeeId: null } as never)
    write.create.mockResolvedValue(row)
    await ZonesServicesImpl.create({ name: "Vinewood" })
    expect(audit.record.mock.calls[0][0].authorId).toBeNull()
  })

  test("rien n'est écrit quand l'action est refusée (nom pris, zone retenue, introuvable)", async () => {
    read.findByName.mockResolvedValue(row)
    await expect(
      ZonesServicesImpl.create({ name: "Vinewood" })
    ).rejects.toBeInstanceOf(Conflict)
    read.countTransactionTypes.mockResolvedValue(new Map([["zone-id", 1]]))
    await expect(ZonesServicesImpl.delete("zone-id")).rejects.toBeInstanceOf(
      Conflict
    )
    read.countTransactionTypes.mockResolvedValue(new Map())
    write.delete.mockResolvedValue(false)
    await expect(ZonesServicesImpl.delete("zone-id")).rejects.toBeInstanceOf(
      NotFound
    )
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("une panne de lecture de l'avant ne fait pas échouer l'action : la ligne manque", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    read.findByIds.mockRejectedValue(new Error("boom"))
    write.delete.mockResolvedValue(true)
    await expect(ZonesServicesImpl.delete("zone-id")).resolves.toBeUndefined()
    expect(audit.record).not.toHaveBeenCalled()
    expect(error).toHaveBeenCalled()
    error.mockRestore()
  })

  test("le seed n'écrit rien dans le journal", async () => {
    read.findAllNames.mockResolvedValue([])
    write.createMany.mockResolvedValue([row])
    await ZonesServicesImpl.seedDefaults([{ name: "Vinewood" }])
    expect(audit.record).not.toHaveBeenCalled()
    expect(audit.recordMany).not.toHaveBeenCalled()
  })
})
