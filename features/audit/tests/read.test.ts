// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { NotFound } from "@/core/http/http-errors"
import { AccountsServicesImpl } from "@/features/accounts/services"
import {
  ForbiddenError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import type { AuditLogDetailRow, AuditLogRow } from "../entities/repository"
import { AuditReadRepositoriesImpl } from "../repositories/read"
import { AuditServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn(), requireUser: vi.fn() },
}))
// Les repositories ouvrent la base : on les isole.
vi.mock("../repositories/read", () => ({
  AuditReadRepositoriesImpl: { findPage: vi.fn(), findById: vi.fn() },
}))
vi.mock("../repositories/write", () => ({
  AuditWriteRepositoriesImpl: { createMany: vi.fn() },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const read = vi.mocked(AuditReadRepositoriesImpl)

const system = { role: { kind: "system" } }
const patron = { role: { kind: "default" } }

const base = {
  id: "log-1",
  createdAt: new Date("2026-11-20T09:58:00"),
  action: "property.updated",
  resource: "property",
  category: "property",
  targetId: "property-id",
  targetLabel: "Duplex Mirror Park",
  batchId: null,
  authorId: "employee-id",
  authorFirstName: "Éva",
  authorLastName: "Stone",
  authorPhotoKey: "photos/employees/1.jpg",
  authorRole: "Patron",
  restorable: false,
}

const row: AuditLogRow = {
  ...base,
  context: { commercialMode: undefined },
  changedFields: ["name", "salePrice"],
  amount: null,
}

beforeEach(() => {
  vi.resetAllMocks()
  accounts.requirePermission.mockResolvedValue(patron as never)
  read.findPage.mockResolvedValue({ rows: [row], total: 1, totalPage: 1 })
})

describe.each([
  ["collections", () => AuditServicesImpl.collections()],
  ["getById", () => AuditServicesImpl.getById("log-1")],
] as const)("%s : contrôle d'accès", (_name, call) => {
  test("exige audit-log:read-all : celle de ses seules actions (`read`) ne suffit pas", async () => {
    await call().catch(() => undefined)
    expect(accounts.requirePermission).toHaveBeenCalledWith(
      "audit-log:read-all"
    )
  })

  test("ForbiddenError sans la permission : rien n'est lu", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("audit-log:read-all")
    )
    await expect(call()).rejects.toBeInstanceOf(ForbiddenError)
    expect(read.findPage).not.toHaveBeenCalled()
    expect(read.findById).not.toHaveBeenCalled()
  })

  test("UnauthenticatedError sans session", async () => {
    accounts.requirePermission.mockRejectedValue(new UnauthenticatedError())
    await expect(call()).rejects.toBeInstanceOf(UnauthenticatedError)
  })
})

describe("collections", () => {
  test("sans argument : la première page, la plus récente d'abord, 25 lignes", async () => {
    await AuditServicesImpl.collections()
    expect(read.findPage).toHaveBeenCalledWith({
      page: 1,
      pageSize: 25,
      search: "",
      orderBy: "createdAt",
      orderDirection: "desc",
    })
  })

  test("transmet les filtres validés au repository", async () => {
    await AuditServicesImpl.collections({
      search: " éclipse ",
      from: "2026-11-16",
      to: "2026-11-20",
      authorIds: "a,b",
      categories: "sale,rental",
      orderBy: "author",
      orderDirection: "asc",
    })
    expect(read.findPage).toHaveBeenCalledWith(
      expect.objectContaining({
        search: "éclipse",
        from: "2026-11-16",
        to: "2026-11-20",
        authorIds: ["a", "b"],
        categories: ["sale", "rental"],
        orderBy: "author",
        orderDirection: "asc",
      })
    )
  })

  test("ValidationError sur une query invalide : rien n'est lu", async () => {
    for (const query of [
      { pageSize: 1000 },
      { from: "2026-11-20", to: "2026-11-16" },
      { categories: "inconnue" },
      { orderBy: "data" },
    ]) {
      await expect(
        AuditServicesImpl.collections(query as never)
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(read.findPage).not.toHaveBeenCalled()
  })

  test("rend la page paginée, chaque ligne en vue : titre, résumé, cible figée, auteur avec sa photo", async () => {
    const page = await AuditServicesImpl.collections()
    expect(page).toMatchObject({
      total: 1,
      page: 1,
      pageSize: 25,
      pageCount: 1,
    })
    expect(page.items).toEqual([
      {
        id: "log-1",
        createdAt: base.createdAt,
        action: "property.updated",
        resource: "property",
        category: "property",
        title: "Bien modifié",
        summary: "Nom, Prix de vente",
        target: { id: "property-id", label: "Duplex Mirror Park" },
        author: {
          id: "employee-id",
          firstName: "Éva",
          lastName: "Stone",
          photoUrl: "/api/v1/media?key=photos%2Femployees%2F1.jpg",
          role: "Patron",
        },
        batchId: null,
        commercialMode: null,
        amount: null,
        restorable: false,
      },
    ])
  })

  test("une transaction : son mode dans le titre, son total dans la ligne", async () => {
    read.findPage.mockResolvedValue({
      rows: [
        {
          ...row,
          action: "transaction.created",
          resource: "transaction",
          category: "sale",
          context: { commercialMode: "sale" },
          changedFields: [],
          amount: 71000,
        },
      ],
      total: 1,
      totalPage: 1,
    })
    const [item] = (await AuditServicesImpl.collections()).items
    expect(item).toMatchObject({
      title: "Vente ajoutée",
      summary: null,
      commercialMode: "sale",
      amount: 71000,
    })
  })

  test("une action sans employé n'a pas d'auteur ; sans photo ni compte, l'auteur n'a ni photo ni grade", async () => {
    read.findPage.mockResolvedValue({
      rows: [
        {
          ...row,
          id: "a",
          authorId: null,
          authorFirstName: null,
          authorLastName: null,
          authorPhotoKey: null,
          authorRole: null,
        },
        { ...row, id: "b", authorPhotoKey: null, authorRole: null },
      ],
      total: 2,
      totalPage: 1,
    })
    const [noAuthor, noPhoto] = (await AuditServicesImpl.collections()).items
    expect(noAuthor.author).toBeNull()
    expect(noPhoto.author).toMatchObject({ photoUrl: null, role: null })
  })

  test("une action retirée du catalogue ne casse pas la liste : sa clé tient lieu de titre", async () => {
    read.findPage.mockResolvedValue({
      rows: [
        { ...row, action: "zone.created", resource: "zone", changedFields: [] },
      ],
      total: 1,
      totalPage: 1,
    })
    const [item] = (await AuditServicesImpl.collections()).items
    expect(item).toMatchObject({ title: "zone.created", summary: null })
  })

  describe("« À restaurer » (restorable)", () => {
    test("réservé au rôle système : ForbiddenError sinon, sans lecture", async () => {
      await expect(
        AuditServicesImpl.collections({ restorable: true })
      ).rejects.toMatchObject({ permission: "audit-log:restore" })
      expect(read.findPage).not.toHaveBeenCalled()
    })

    test("le rôle système l'obtient", async () => {
      accounts.requirePermission.mockResolvedValue(system as never)
      await AuditServicesImpl.collections({ restorable: "true" })
      expect(read.findPage).toHaveBeenCalledWith(
        expect.objectContaining({ restorable: true })
      )
    })

    test("`restorable=false` ou absent n'est pas une demande de restauration : aucun refus", async () => {
      await AuditServicesImpl.collections({ restorable: "false" })
      await AuditServicesImpl.collections()
      expect(read.findPage).toHaveBeenCalledTimes(2)
    })
  })
})

describe("getById", () => {
  const detailRow = (
    action: string,
    resource: string,
    data: AuditLogDetailRow["data"]
  ): AuditLogDetailRow => ({ ...base, action, resource, data })

  test("ValidationError sur un identifiant vide : rien n'est lu", async () => {
    await expect(AuditServicesImpl.getById(" ")).rejects.toBeInstanceOf(
      ValidationError
    )
    expect(read.findById).not.toHaveBeenCalled()
  })

  test("NotFound pour une ligne inconnue", async () => {
    read.findById.mockResolvedValue(null)
    await expect(AuditServicesImpl.getById("nope")).rejects.toBeInstanceOf(
      NotFound
    )
  })

  test("une modification : ce qui a changé, en libellé / ancien / nouveau", async () => {
    read.findById.mockResolvedValue(
      detailRow("property.updated", "property", {
        v: 1,
        changes: [
          { field: "name", from: "Duplex Mirror Pk", to: "Duplex Mirror Park" },
          { field: "salePrice", from: 1200000, to: 1250000 },
          {
            field: "photos",
            added: [{ id: "m1", name: "salon-01.jpg" }],
            removed: [],
          },
        ],
        context: { commercialMode: "both" },
      })
    )
    const detail = await AuditServicesImpl.getById("log-1")
    expect(read.findById).toHaveBeenCalledWith("log-1")
    expect(detail).toMatchObject({
      id: "log-1",
      title: "Bien modifié",
      summary: "Nom, Prix de vente, Photos",
      kind: "updated",
      version: 1,
      input: [],
      snapshot: [],
      context: { commercialMode: "both" },
    })
    expect(detail.changes.map((change) => change.type)).toEqual([
      "value",
      "value",
      "list",
    ])
    expect(detail.changes[1]).toMatchObject({
      label: "Prix de vente",
      from: 1200000,
      to: 1250000,
    })
  })

  test("une création : la saisie ; une suppression : l'instantané ; chacun en libellé / valeur", async () => {
    read.findById.mockResolvedValue(
      detailRow("client.created", "client", {
        v: 1,
        input: { gender: "male", firstName: "Malick" },
      })
    )
    const created = await AuditServicesImpl.getById("log-1")
    expect(created.kind).toBe("created")
    expect(created.input).toEqual([
      { field: "firstName", label: "Prénom", nature: "text", value: "Malick" },
      { field: "gender", label: "Genre", nature: "enum", value: "Homme" },
    ])
    expect(created.changes).toEqual([])

    read.findById.mockResolvedValue(
      detailRow("client.deleted", "client", {
        v: 1,
        snapshot: { firstName: "Zoé" },
      })
    )
    const deleted = await AuditServicesImpl.getById("log-1")
    expect(deleted.kind).toBe("deleted")
    expect(deleted.snapshot).toHaveLength(1)
  })

  test("une transaction : le mode et le total viennent de `data`", async () => {
    read.findById.mockResolvedValue(
      detailRow("transaction.created", "transaction", {
        v: 1,
        input: { total: 71000, status: "ongoing" },
        context: { commercialMode: "rental" },
      })
    )
    const detail = await AuditServicesImpl.getById("log-1")
    expect(detail).toMatchObject({
      title: "Location ajoutée",
      commercialMode: "rental",
      amount: 71000,
    })
  })

  test("une version de `data` inconnue ou absente s'affiche, sans faire échouer la page", async () => {
    read.findById.mockResolvedValue(
      detailRow("zone.created", "zone", {
        v: 9,
        input: { name: "Nord" },
      } as never)
    )
    const detail = await AuditServicesImpl.getById("log-1")
    expect(detail).toMatchObject({
      title: "zone.created",
      version: 9,
      kind: "event",
    })
    expect(detail.input).toEqual([
      { field: "name", label: "name", nature: "unknown", value: "Nord" },
    ])
  })
})
