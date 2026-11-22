// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { BadRequest, Conflict, NotFound } from "@/core/http/http-errors"
import type { TaxesSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { AuditServicesImpl } from "@/features/audit/services"
import {
  ForbiddenError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import { TaxesReadRepositoriesImpl } from "../repositories/read"
import { TaxesWriteRepositoriesImpl } from "../repositories/write"
import { TaxesServicesImpl } from "../services"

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
  TaxesReadRepositoriesImpl: {
    findById: vi.fn(),
    findByIds: vi.fn(),
    findByName: vi.fn(),
    findPage: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  TaxesWriteRepositoriesImpl: {
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const audit = vi.mocked(AuditServicesImpl)
const read = vi.mocked(TaxesReadRepositoriesImpl)
const write = vi.mocked(TaxesWriteRepositoriesImpl)

const row: TaxesSqlInfer = {
  id: "tax-id",
  name: "Taxe de vente",
  type: "percent",
  value: 7,
  description: "Sur chaque vente",
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T09:00:00Z"),
  deletedAt: null,
}

const tax = {
  id: "tax-id",
  name: "Taxe de vente",
  type: "percent",
  value: 7,
  description: "Sur chaque vente",
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
}

beforeEach(() => {
  vi.resetAllMocks()
  accounts.requirePermission.mockResolvedValue({} as never)
})

// Chaque méthode refuse avant de lire, d'écrire ou même de valider l'entrée.
describe.each([
  ["getById", "tax:read", () => TaxesServicesImpl.getById("tax-id")],
  ["collections", "tax:read", () => TaxesServicesImpl.collections()],
  [
    "create",
    "tax:create",
    () =>
      TaxesServicesImpl.create({
        name: "Taxe de luxe",
        type: "percent",
        value: 10,
      }),
  ],
  [
    "update",
    "tax:update",
    () => TaxesServicesImpl.update("tax-id", { value: 2 }),
  ],
  ["delete", "tax:delete", () => TaxesServicesImpl.delete("tax-id")],
  [
    "deleteMany",
    "tax:delete",
    () => TaxesServicesImpl.deleteMany({ ids: ["tax-id"] }),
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
  test("renvoie la taxe, description comprise", async () => {
    read.findById.mockResolvedValue(row)
    expect(await TaxesServicesImpl.getById("tax-id")).toEqual(tax)
    expect(read.findById).toHaveBeenCalledWith("tax-id")
  })

  test("une taxe sans description la renvoie à null", async () => {
    read.findById.mockResolvedValue({ ...row, description: null })
    expect((await TaxesServicesImpl.getById("tax-id")).description).toBeNull()
  })

  test("NotFound si la taxe n'existe pas ou est supprimée", async () => {
    read.findById.mockResolvedValue(null)
    await expect(TaxesServicesImpl.getById("nope")).rejects.toBeInstanceOf(
      NotFound
    )
  })

  test("ValidationError sur un identifiant vide : aucune lecture", async () => {
    await expect(TaxesServicesImpl.getById(" ")).rejects.toBeInstanceOf(
      ValidationError
    )
    expect(read.findById).not.toHaveBeenCalled()
  })
})

describe("collections", () => {
  test("sans argument : première page, défauts transmis au repository", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 1, totalPage: 1 })
    const page = await TaxesServicesImpl.collections()
    expect(read.findPage).toHaveBeenCalledWith({
      page: 1,
      pageSize: 25,
      orderDirection: "desc",
      orderBy: "createdAt",
      search: "",
    })
    expect(page).toEqual({
      items: [tax],
      total: 1,
      page: 1,
      pageSize: 25,
      pageCount: 1,
    })
  })

  test("transmet le filtre « type » (fixe ou pourcentage) ; absent, il ne filtre rien", async () => {
    read.findPage.mockResolvedValue({ rows: [], total: 0, totalPage: 0 })
    await TaxesServicesImpl.collections({ type: "fixed" })
    expect(read.findPage).toHaveBeenLastCalledWith(
      expect.objectContaining({ type: "fixed" })
    )
    await TaxesServicesImpl.collections({ type: "percent", orderBy: "type" })
    expect(read.findPage).toHaveBeenLastCalledWith(
      expect.objectContaining({ type: "percent", orderBy: "type" })
    )
    await TaxesServicesImpl.collections()
    expect(read.findPage.mock.lastCall?.[0]).not.toHaveProperty("type")
  })

  test("ValidationError sur un type inconnu : aucune lecture", async () => {
    await expect(
      TaxesServicesImpl.collections({ type: "rate" as never })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findPage).not.toHaveBeenCalled()
  })

  test("transmet la recherche et le tri, et calcule le nombre de pages sur le total", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 41, totalPage: 3 })
    const page = await TaxesServicesImpl.collections({
      search: " vente ",
      orderBy: "value",
      orderDirection: "asc",
      page: 2,
      pageSize: 20,
    })
    expect(read.findPage).toHaveBeenCalledWith(
      expect.objectContaining({
        search: "vente",
        orderBy: "value",
        orderDirection: "asc",
        page: 2,
        pageSize: 20,
      })
    )
    expect(page).toMatchObject({ total: 41, page: 2, pageCount: 3 })
  })

  test("ValidationError sur une colonne de tri inconnue : aucune lecture", async () => {
    await expect(
      TaxesServicesImpl.collections({ orderBy: "deletedAt" } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findPage).not.toHaveBeenCalled()
  })
})

describe("create", () => {
  test("crée la taxe avec son type, sa valeur entière et sa description, et la renvoie", async () => {
    read.findByName.mockResolvedValue(null)
    write.create.mockResolvedValue(row)
    const created = await TaxesServicesImpl.create({
      name: " Taxe de vente ",
      type: "percent",
      value: 7,
      description: " Sur chaque vente ",
    })
    expect(read.findByName).toHaveBeenCalledWith("Taxe de vente")
    expect(write.create).toHaveBeenCalledWith({
      name: "Taxe de vente",
      type: "percent",
      value: 7,
      description: "Sur chaque vente",
    })
    expect(created).toEqual(tax)
  })

  test("une taxe fixe : un montant en dollars, au-delà de 100 sans problème", async () => {
    read.findByName.mockResolvedValue(null)
    write.create.mockResolvedValue({ ...row, type: "fixed", value: 500 })
    const created = await TaxesServicesImpl.create({
      name: "Frais de dossier",
      type: "fixed",
      value: 500,
    })
    expect(write.create).toHaveBeenCalledWith({
      name: "Frais de dossier",
      type: "fixed",
      value: 500,
    })
    expect(created).toMatchObject({ type: "fixed", value: 500 })
  })

  test("sans description : transmise telle quelle, absente", async () => {
    read.findByName.mockResolvedValue(null)
    write.create.mockResolvedValue({ ...row, description: null })
    await TaxesServicesImpl.create({
      name: "Taxe de luxe",
      type: "percent",
      value: 10,
    })
    expect(write.create).toHaveBeenCalledWith({
      name: "Taxe de luxe",
      type: "percent",
      value: 10,
    })
  })

  test("une description vide ou faite d'espaces est rangée en null", async () => {
    read.findByName.mockResolvedValue(null)
    write.create.mockResolvedValue({ ...row, description: null })
    for (const description of ["", "   "]) {
      await TaxesServicesImpl.create({
        name: "Taxe de luxe",
        type: "percent",
        value: 10,
        description,
      })
      expect(write.create).toHaveBeenLastCalledWith({
        name: "Taxe de luxe",
        type: "percent",
        value: 10,
        description: null,
      })
    }
  })

  test("Conflict si une autre taxe porte déjà ce nom : aucune écriture", async () => {
    read.findByName.mockResolvedValue(row)
    await expect(
      TaxesServicesImpl.create({
        name: "taxe de vente",
        type: "percent",
        value: 1,
      })
    ).rejects.toBeInstanceOf(Conflict)
    expect(write.create).not.toHaveBeenCalled()
  })

  test("ValidationError (nom vide, type ou valeur absents, valeur décimale) : ni lecture ni écriture", async () => {
    await expect(
      TaxesServicesImpl.create({ name: "", type: "percent", value: 1 })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      TaxesServicesImpl.create({ name: "Taxe", type: "percent" } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      TaxesServicesImpl.create({ name: "Taxe", value: 7 } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      TaxesServicesImpl.create({ name: "Taxe", type: "percent", value: 7.5 })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findByName).not.toHaveBeenCalled()
    expect(write.create).not.toHaveBeenCalled()
  })

  test("un pourcentage ne dépasse pas 100, un montant fixe peut : ValidationError sinon", async () => {
    await expect(
      TaxesServicesImpl.create({ name: "Taxe", type: "percent", value: 101 })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      TaxesServicesImpl.create({
        name: "Taxe",
        type: "fixed",
        value: 1_000_001,
      })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      TaxesServicesImpl.create({
        name: "Taxe",
        type: "other" as never,
        value: 1,
      })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.create).not.toHaveBeenCalled()
  })
})

describe("update", () => {
  test("ne transmet que les champs envoyés ; la valeur seule ne cherche pas de doublon", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue({ ...row, value: 5 })
    const updated = await TaxesServicesImpl.update("tax-id", { value: 5 })
    expect(write.update).toHaveBeenCalledWith("tax-id", { value: 5 })
    expect(updated.value).toBe(5)
    expect(read.findByName).not.toHaveBeenCalled()
  })

  test("un taux à zéro est bien transmis", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue({ ...row, value: 0 })
    await TaxesServicesImpl.update("tax-id", { value: 0 })
    expect(write.update).toHaveBeenCalledWith("tax-id", { value: 0 })
  })

  test("la description seule se modifie, sans chercher de doublon", async () => {
    write.update.mockResolvedValue({ ...row, description: "Nouvelle" })
    await TaxesServicesImpl.update("tax-id", { description: " Nouvelle " })
    expect(write.update).toHaveBeenCalledWith("tax-id", {
      description: "Nouvelle",
    })
    expect(read.findByName).not.toHaveBeenCalled()
  })

  test("null ou un texte vide efface la description", async () => {
    write.update.mockResolvedValue({ ...row, description: null })
    for (const description of [null, "", "  "]) {
      await TaxesServicesImpl.update("tax-id", { description })
      expect(write.update).toHaveBeenLastCalledWith("tax-id", {
        description: null,
      })
    }
  })

  test("garder son propre nom (casse changée) n'est pas un conflit", async () => {
    read.findByName.mockResolvedValue(row)
    write.update.mockResolvedValue({ ...row, name: "TAXE DE VENTE" })
    await TaxesServicesImpl.update("tax-id", { name: "TAXE DE VENTE" })
    expect(write.update).toHaveBeenCalledWith("tax-id", {
      name: "TAXE DE VENTE",
    })
  })

  test("Conflict si le nouveau nom est celui d'une autre taxe : aucune écriture", async () => {
    read.findByName.mockResolvedValue({ ...row, id: "other-id" })
    await expect(
      TaxesServicesImpl.update("tax-id", { name: "Taxe de luxe" })
    ).rejects.toBeInstanceOf(Conflict)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("NotFound si la taxe n'existe pas ou est supprimée", async () => {
    read.findById.mockResolvedValue(null)
    write.update.mockResolvedValue(null)
    await expect(
      TaxesServicesImpl.update("nope", { value: 2 })
    ).rejects.toBeInstanceOf(NotFound)
    await expect(
      TaxesServicesImpl.update("nope", { description: "x" })
    ).rejects.toBeInstanceOf(NotFound)
    expect(write.update).toHaveBeenCalledTimes(1)
  })

  test("le type se change avec sa valeur, ou seul : la valeur enregistrée doit y tenir", async () => {
    // Une taxe en pourcentage devient fixe : 7 % devient 7 $.
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue({ ...row, type: "fixed" })
    await TaxesServicesImpl.update("tax-id", { type: "fixed" })
    expect(write.update).toHaveBeenCalledWith("tax-id", { type: "fixed" })

    // Une taxe fixe de 500 $ ne devient pas « 500 % » : refus, aucune écriture.
    write.update.mockClear()
    read.findById.mockResolvedValue({ ...row, type: "fixed", value: 500 })
    await expect(
      TaxesServicesImpl.update("tax-id", { type: "percent" })
    ).rejects.toBeInstanceOf(BadRequest)
    expect(write.update).not.toHaveBeenCalled()

    // Avec une valeur de pourcentage en même temps, c'est bon.
    write.update.mockResolvedValue({ ...row, type: "percent", value: 10 })
    await TaxesServicesImpl.update("tax-id", { type: "percent", value: 10 })
    expect(write.update).toHaveBeenCalledWith("tax-id", {
      type: "percent",
      value: 10,
    })
  })

  test("la valeur seule est contrôlée avec le type enregistré : 500 % refusé, 500 $ accepté", async () => {
    read.findById.mockResolvedValue(row)
    await expect(
      TaxesServicesImpl.update("tax-id", { value: 500 })
    ).rejects.toBeInstanceOf(BadRequest)
    expect(write.update).not.toHaveBeenCalled()

    read.findById.mockResolvedValue({ ...row, type: "fixed", value: 100 })
    write.update.mockResolvedValue({ ...row, type: "fixed", value: 500 })
    await TaxesServicesImpl.update("tax-id", { value: 500 })
    expect(write.update).toHaveBeenCalledWith("tax-id", { value: 500 })
  })

  test("le type et une valeur de pourcentage trop haute envoyés ensemble : ValidationError", async () => {
    await expect(
      TaxesServicesImpl.update("tax-id", { type: "percent", value: 500 })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findById).not.toHaveBeenCalled()
    expect(write.update).not.toHaveBeenCalled()
  })

  test("ValidationError sur une modification vide ou un identifiant vide : aucune écriture", async () => {
    await expect(TaxesServicesImpl.update("tax-id", {})).rejects.toBeInstanceOf(
      ValidationError
    )
    await expect(
      TaxesServicesImpl.update(" ", { value: 2 })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.update).not.toHaveBeenCalled()
  })
})

describe("delete", () => {
  test("supprime la taxe", async () => {
    write.delete.mockResolvedValue(true)
    await expect(TaxesServicesImpl.delete("tax-id")).resolves.toBeUndefined()
    expect(write.delete).toHaveBeenCalledWith("tax-id")
  })

  test("NotFound si la taxe n'existe pas ou est déjà supprimée", async () => {
    write.delete.mockResolvedValue(false)
    await expect(TaxesServicesImpl.delete("nope")).rejects.toBeInstanceOf(
      NotFound
    )
  })

  test("ValidationError sur un identifiant vide : aucune écriture", async () => {
    await expect(TaxesServicesImpl.delete("")).rejects.toBeInstanceOf(
      ValidationError
    )
    expect(write.delete).not.toHaveBeenCalled()
  })
})

describe("deleteMany", () => {
  test("résultat taxe par taxe : les supprimées en success, les autres en fail avec leur raison", async () => {
    write.deleteMany.mockResolvedValue(["a", "b"])
    expect(
      await TaxesServicesImpl.deleteMany({ ids: ["a", "inconnu", "b"] })
    ).toEqual({
      success: ["a", "b"],
      fail: [{ id: "inconnu", reason: "Taxe introuvable." }],
    })
    expect(write.deleteMany).toHaveBeenCalledWith(["a", "inconnu", "b"])
  })

  test("les deux listes gardent l'ordre de la demande, quel que soit l'ordre de la base", async () => {
    write.deleteMany.mockResolvedValue(["c", "a"])
    const result = await TaxesServicesImpl.deleteMany({
      ids: ["a", "b", "c", "d"],
    })
    expect(result.success).toEqual(["a", "c"])
    expect(result.fail.map(({ id }) => id)).toEqual(["b", "d"])
  })

  test("aucune taxe trouvée : tout en fail, sans erreur", async () => {
    write.deleteMany.mockResolvedValue([])
    const result = await TaxesServicesImpl.deleteMany({ ids: ["a", "b"] })
    expect(result.success).toEqual([])
    expect(result.fail).toHaveLength(2)
  })

  test("un identifiant en double n'est transmis qu'une fois", async () => {
    write.deleteMany.mockResolvedValue(["a"])
    await TaxesServicesImpl.deleteMany({ ids: ["a", "a"] })
    expect(write.deleteMany).toHaveBeenCalledWith(["a"])
  })

  test("ValidationError sur une sélection vide : aucune écriture", async () => {
    await expect(
      TaxesServicesImpl.deleteMany({ ids: [] })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.deleteMany).not.toHaveBeenCalled()
  })
})

describe("journal d'audit", () => {
  const fixed: TaxesSqlInfer = {
    ...row,
    id: "fixed-id",
    name: "Frais de dossier",
    type: "fixed",
    value: 500,
    description: null,
  }

  beforeEach(() => {
    accounts.requirePermission.mockResolvedValue({
      employeeId: "emp-1",
    } as never)
    read.findByName.mockResolvedValue(null)
  })

  test("création d'un pourcentage : un taux, pas de montant", async () => {
    write.create.mockResolvedValue(row)
    await TaxesServicesImpl.create({
      name: "Taxe de vente",
      type: "percent",
      value: 7,
      description: "Sur chaque vente",
    })
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "emp-1",
      action: "tax.created",
      targetId: "tax-id",
      targetLabel: "Taxe de vente",
      searchTerms: [],
      data: {
        input: {
          name: "Taxe de vente",
          type: "percent",
          rate: 7,
          description: "Sur chaque vente",
        },
      },
    })
  })

  test("création d'une taxe fixe : un montant, pas de taux", async () => {
    write.create.mockResolvedValue(fixed)
    await TaxesServicesImpl.create({
      name: "Frais de dossier",
      type: "fixed",
      value: 500,
    })
    expect(audit.record.mock.calls[0][0].data).toEqual({
      input: { name: "Frais de dossier", type: "fixed", amount: 500 },
    })
  })

  test("modification du taux : un seul champ change ; l'ancien nom reste cherchable", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue({ ...row, name: "TVA", value: 8 })
    await TaxesServicesImpl.update("tax-id", { name: "TVA", value: 8 })
    // La lecture de l'avant sert aussi à la cohérence du type et de la valeur : une seule lecture.
    expect(read.findById).toHaveBeenCalledTimes(1)
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "emp-1",
      action: "tax.updated",
      targetId: "tax-id",
      targetLabel: "TVA",
      searchTerms: ["Taxe de vente"],
      data: {
        changes: [
          { field: "name", from: "Taxe de vente", to: "TVA" },
          { field: "rate", from: 7, to: 8 },
        ],
      },
    })
  })

  test("changer le type : le type, le montant qui apparaît et le taux qui disparaît", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue({ ...row, type: "fixed", value: 100 })
    await TaxesServicesImpl.update("tax-id", { type: "fixed", value: 100 })
    expect(audit.record.mock.calls[0][0].data?.changes).toEqual([
      { field: "type", from: "percent", to: "fixed" },
      { field: "amount", from: null, to: 100 },
      { field: "rate", from: 7, to: null },
    ])
  })

  test("description effacée : l'ancienne valeur, puis `null`", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue({ ...row, description: null })
    await TaxesServicesImpl.update("tax-id", { description: null })
    expect(audit.record.mock.calls[0][0].data?.changes).toEqual([
      { field: "description", from: "Sur chaque vente", to: null },
    ])
  })

  test("aucune ligne quand rien ne change", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue(row)
    await TaxesServicesImpl.update("tax-id", {
      name: "Taxe de vente",
      value: 7,
    })
    expect(write.update).toHaveBeenCalledTimes(1)
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("suppression : l'instantané, relu avant d'être supprimé", async () => {
    read.findById.mockResolvedValue(fixed)
    write.delete.mockImplementation(async () => {
      expect(read.findById).toHaveBeenCalledWith("fixed-id")
      return true
    })
    await TaxesServicesImpl.delete("fixed-id")
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "emp-1",
      action: "tax.deleted",
      targetId: "fixed-id",
      targetLabel: "Frais de dossier",
      searchTerms: [],
      data: {
        snapshot: { name: "Frais de dossier", type: "fixed", amount: 500 },
      },
    })
  })

  test("suppression multiple : une ligne par taxe réellement supprimée, en un lot, dans l'ordre de la demande", async () => {
    read.findByIds.mockResolvedValue([fixed, row])
    write.deleteMany.mockResolvedValue(["fixed-id", "tax-id"])
    await TaxesServicesImpl.deleteMany({ ids: ["tax-id", "ghost", "fixed-id"] })
    expect(audit.record).not.toHaveBeenCalled()
    const [events] = vi.mocked(audit.recordMany).mock.calls[0]
    expect(events.map((event) => event.targetId)).toEqual([
      "tax-id",
      "fixed-id",
    ])
    expect(events.every((event) => event.action === "tax.deleted")).toBe(true)
  })

  test("un compte sans fiche employé : l'auteur est `null`", async () => {
    accounts.requirePermission.mockResolvedValue({ employeeId: null } as never)
    write.create.mockResolvedValue(row)
    await TaxesServicesImpl.create({
      name: "Taxe de vente",
      type: "percent",
      value: 7,
    })
    expect(audit.record.mock.calls[0][0].authorId).toBeNull()
  })

  test("rien n'est écrit quand l'action est refusée (nom pris, introuvable)", async () => {
    read.findByName.mockResolvedValue(row)
    await expect(
      TaxesServicesImpl.create({
        name: "Taxe de vente",
        type: "percent",
        value: 7,
      })
    ).rejects.toBeInstanceOf(Conflict)
    write.delete.mockResolvedValue(false)
    await expect(TaxesServicesImpl.delete("tax-id")).rejects.toBeInstanceOf(
      NotFound
    )
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("une panne de lecture de l'avant ne fait pas échouer la suppression : la ligne manque", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    read.findById.mockRejectedValue(new Error("boom"))
    write.delete.mockResolvedValue(true)
    await expect(TaxesServicesImpl.delete("tax-id")).resolves.toBeUndefined()
    expect(audit.record).not.toHaveBeenCalled()
    expect(error).toHaveBeenCalled()
    error.mockRestore()
  })

  test("une taxe introuvable à la modification d'un type : NotFound, rien n'est écrit", async () => {
    read.findById.mockResolvedValue(null)
    await expect(
      TaxesServicesImpl.update("tax-id", { value: 8 })
    ).rejects.toBeInstanceOf(NotFound)
    expect(audit.record).not.toHaveBeenCalled()
  })
})
