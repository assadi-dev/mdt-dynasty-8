// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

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
  inputClient: null,
  inputProperty: null,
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
    expect(read.findPage).toHaveBeenCalledWith(
      {
        page: 1,
        pageSize: 25,
        search: "",
        orderBy: "createdAt",
        orderDirection: "desc",
      },
      // Un lecteur qui n'est pas le rôle système ne voit pas les catégories « privé ».
      { hiddenCategories: ["private"] }
    )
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
      }),
      expect.anything()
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

  test("l'ajout d'une location ou vente : le bien en cible, « Client : Prénom Nom » dessous, même pour une ligne écrite avant (cible « Prénom Nom · Bien »)", async () => {
    read.findPage.mockResolvedValue({
      rows: [
        {
          ...row,
          action: "transaction.created",
          resource: "transaction",
          category: "sale",
          targetLabel: "Channel Coco · Appart Orange 1",
          context: { commercialMode: "sale" },
          changedFields: [],
          amount: 200000,
          inputClient: "Channel Coco",
          inputProperty: "Appart Orange 1",
        },
      ],
      total: 1,
      totalPage: 1,
    })
    const [item] = (await AuditServicesImpl.collections()).items
    expect(item).toMatchObject({
      title: "Vente ajoutée",
      target: { label: "Appart Orange 1" },
      summary: "Client : Channel Coco",
      amount: 200000,
    })
  })

  test("l'ajout d'un client : « Prénom Nom » dessous ; sa suppression ou sa modification n'ont pas cette ligne", async () => {
    const client = {
      ...row,
      resource: "client",
      category: "client",
      targetLabel: "Channel Coco",
      changedFields: [],
    }
    read.findPage.mockResolvedValue({
      rows: [
        { ...client, id: "a", action: "client.created" },
        { ...client, id: "b", action: "client.deleted" },
        {
          ...client,
          id: "c",
          action: "client.updated",
          changedFields: ["phone"],
        },
      ],
      total: 3,
      totalPage: 1,
    })
    const items = (await AuditServicesImpl.collections()).items
    expect(items.map((item) => item.summary)).toEqual([
      "Channel Coco",
      null,
      "Téléphone",
    ])
    expect(items[0].target.label).toBe("Channel Coco")
  })

  test("le grade d'un employé : « Grade : Employé → Manageur » dessous, lu dans le contexte ; une ligne d'avant n'a que « Grade »", async () => {
    const employee = {
      ...row,
      action: "employee.updated",
      resource: "employee",
      category: "team",
      targetLabel: "Serena Sexton",
      changedFields: ["roleId"],
    }
    read.findPage.mockResolvedValue({
      rows: [
        {
          ...employee,
          id: "a",
          context: { previousRole: "Employé", role: "Manageur" },
        },
        { ...employee, id: "b", context: null },
      ],
      total: 2,
      totalPage: 1,
    })
    const items = (await AuditServicesImpl.collections()).items
    expect(items.map((item) => item.title)).toEqual([
      "Employé modifié",
      "Employé modifié",
    ])
    expect(items.map((item) => item.summary)).toEqual([
      "Grade : Employé → Manageur",
      "Grade",
    ])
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
        {
          ...row,
          action: "ghost.created",
          resource: "ghost",
          changedFields: [],
        },
      ],
      total: 1,
      totalPage: 1,
    })
    const [item] = (await AuditServicesImpl.collections()).items
    expect(item).toMatchObject({ title: "ghost.created", summary: null })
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
        expect.objectContaining({ restorable: true }),
        expect.anything()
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

  test("l'ajout d'une location ou vente : le bien en cible et le client dessous, lus dans la saisie", async () => {
    read.findById.mockResolvedValue({
      ...detailRow("transaction.created", "transaction", {
        v: 1,
        input: {
          clientId: { id: "c1", label: "Channel Coco" },
          propertyId: { id: "p1", label: "Appart Orange 1" },
          total: 200000,
        },
        context: { commercialMode: "sale" },
      }),
      targetLabel: "Channel Coco · Appart Orange 1",
    })
    const detail = await AuditServicesImpl.getById("log-1")
    expect(detail).toMatchObject({
      title: "Vente ajoutée",
      target: { label: "Appart Orange 1" },
      summary: "Client : Channel Coco",
      amount: 200000,
    })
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
      detailRow("ghost.created", "ghost", {
        v: 9,
        input: { name: "Nord" },
      } as never)
    )
    const detail = await AuditServicesImpl.getById("log-1")
    expect(detail).toMatchObject({
      title: "ghost.created",
      version: 9,
      kind: "event",
    })
    expect(detail.input).toEqual([
      { field: "name", label: "name", nature: "unknown", value: "Nord" },
    ])
  })
})

// « Mes activités » (`audit-log:read`) : les mêmes lignes et les mêmes vues que la page admin, bornées à la fiche de la session.
describe("listMyActivities", () => {
  const me = { employeeId: "my-employee-id", role: { kind: "default" } }

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-11-22T10:00:00"))
    accounts.requirePermission.mockResolvedValue(me as never)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  test("exige audit-log:read (ses actions), pas read-all", async () => {
    await AuditServicesImpl.listMyActivities()
    expect(accounts.requirePermission).toHaveBeenCalledWith("audit-log:read")
    expect(accounts.requirePermission).not.toHaveBeenCalledWith(
      "audit-log:read-all"
    )
  })

  test("ValidationError sur un filtre invalide, avant toute lecture", async () => {
    await expect(
      AuditServicesImpl.listMyActivities({ from: "pas-un-jour" })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(accounts.requirePermission).not.toHaveBeenCalled()
    expect(read.findPage).not.toHaveBeenCalled()
  })

  test("ForbiddenError sans la permission : rien n'est lu", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("audit-log:read")
    )
    await expect(AuditServicesImpl.listMyActivities()).rejects.toBeInstanceOf(
      ForbiddenError
    )
    expect(read.findPage).not.toHaveBeenCalled()
  })

  test("UnauthenticatedError sans session", async () => {
    accounts.requirePermission.mockRejectedValue(new UnauthenticatedError())
    await expect(AuditServicesImpl.listMyActivities()).rejects.toBeInstanceOf(
      UnauthenticatedError
    )
  })

  test("sans filtre : les actions de la fiche de la session, toute la période, toutes catégories du profil, 8 par page", async () => {
    await AuditServicesImpl.listMyActivities()
    expect(read.findPage).toHaveBeenCalledWith(
      {
        page: 1,
        pageSize: 8,
        search: "",
        orderBy: "createdAt",
        orderDirection: "desc",
        authorIds: ["my-employee-id"],
        categories: ["sale", "rental", "property", "client", "account"],
      },
      { hiddenCategories: ["private"] }
    )
  })

  test("l'auteur vient de la session, jamais de la requête", async () => {
    await AuditServicesImpl.listMyActivities({
      authorIds: ["someone-else"],
    } as never)
    expect(read.findPage.mock.calls[0][0].authorIds).toEqual(["my-employee-id"])
  })

  test("les catégories choisies (à plusieurs), la recherche et la plage de jours se transmettent", async () => {
    await AuditServicesImpl.listMyActivities({
      types: ["sale", "rental"],
      search: " éclipse ",
      from: "2026-11-16",
      to: "2026-11-22",
    })
    expect(read.findPage).toHaveBeenCalledWith(
      expect.objectContaining({
        categories: ["sale", "rental"],
        search: "éclipse",
        from: "2026-11-16",
        to: "2026-11-22",
      }),
      expect.anything()
    )
  })

  test("une catégorie d'équipe ou d'agence est refusée : le profil ne les montre jamais", async () => {
    await expect(
      AuditServicesImpl.listMyActivities({ types: ["team" as never] })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findPage).not.toHaveBeenCalled()
  })

  test("rend les mêmes vues que la page admin", async () => {
    const page = await AuditServicesImpl.listMyActivities()
    expect(page.items).toHaveLength(1)
    expect(page.items[0]).toMatchObject({
      id: "log-1",
      title: "Bien modifié",
      summary: "Nom, Prix de vente",
      target: { label: "Duplex Mirror Park" },
    })
  })

  test.each([
    // offset, lignes rendues, total, décalage suivant
    [0, 8, 20, 8],
    [8, 8, 20, 16],
    [16, 4, 20, null],
    [0, 3, 3, null],
    [0, 0, 0, null],
  ])(
    "décalage %i : %i lignes sur %i → page suivante à %s",
    async (offset, count, total, next) => {
      read.findPage.mockResolvedValue({
        rows: Array.from({ length: count }, (_, i) => ({
          ...row,
          id: `l${i}`,
        })),
        total,
        totalPage: Math.ceil(total / 8),
      })
      const page = await AuditServicesImpl.listMyActivities({ offset })
      expect(read.findPage.mock.calls[0][0].page).toBe(offset / 8 + 1)
      expect(page.total).toBe(total)
      expect(page.nextOffset).toBe(next)
    }
  )

  test("un décalage qui n'est pas un multiple de la page est arrondi à sa page", async () => {
    await AuditServicesImpl.listMyActivities({ offset: 11 })
    expect(read.findPage.mock.calls[0][0].page).toBe(2)
  })

  test("une personne sans fiche employé n'a aucune action : aucune lecture", async () => {
    accounts.requirePermission.mockResolvedValue({ employeeId: null } as never)
    expect(await AuditServicesImpl.listMyActivities()).toEqual({
      items: [],
      total: 0,
      nextOffset: null,
    })
    expect(read.findPage).not.toHaveBeenCalled()
  })
})

describe("getMyActivitySummary", () => {
  const me = { employeeId: "my-employee-id" }

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-11-22T10:00:00"))
    accounts.requirePermission.mockResolvedValue(me as never)
    read.countCreations.mockResolvedValue([])
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  test("exige audit-log:read ; ValidationError sur une plage invalide, avant toute lecture", async () => {
    await AuditServicesImpl.getMyActivitySummary()
    expect(accounts.requirePermission).toHaveBeenCalledWith("audit-log:read")
    await expect(
      AuditServicesImpl.getMyActivitySummary({ from: "x" })
    ).rejects.toBeInstanceOf(ValidationError)
  })

  test("ForbiddenError et UnauthenticatedError : rien n'est lu", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("audit-log:read")
    )
    await expect(
      AuditServicesImpl.getMyActivitySummary()
    ).rejects.toBeInstanceOf(ForbiddenError)
    accounts.requirePermission.mockRejectedValue(new UnauthenticatedError())
    await expect(
      AuditServicesImpl.getMyActivitySummary()
    ).rejects.toBeInstanceOf(UnauthenticatedError)
    expect(read.countCreations).not.toHaveBeenCalled()
  })

  test("compte la période courante et la précédente, de la fiche de la session", async () => {
    await AuditServicesImpl.getMyActivitySummary({
      from: "2026-11-16",
      to: "2026-11-22",
    })
    expect(read.countCreations).toHaveBeenCalledTimes(2)
    expect(read.countCreations).toHaveBeenCalledWith({
      authorId: "my-employee-id",
      from: new Date("2026-11-16T00:00:00"),
      to: new Date("2026-11-23T00:00:00"),
    })
    expect(read.countCreations).toHaveBeenCalledWith({
      authorId: "my-employee-id",
      from: new Date("2026-11-09T00:00:00"),
      to: new Date("2026-11-16T00:00:00"),
    })
  })

  test("quatre indicateurs, dans l'ordre : ventes, locations, biens, clients ; l'écart est celui de la période précédente", async () => {
    read.countCreations
      .mockResolvedValueOnce([
        { action: "transaction.created", category: "sale", total: 3 },
        { action: "transaction.created", category: "rental", total: 5 },
        { action: "property.created", category: "property", total: 2 },
        { action: "client.created", category: "client", total: 7 },
      ])
      .mockResolvedValueOnce([
        { action: "transaction.created", category: "sale", total: 1 },
        { action: "transaction.created", category: "rental", total: 5 },
        { action: "property.created", category: "property", total: 4 },
      ])
    const summary = await AuditServicesImpl.getMyActivitySummary({
      from: "2026-11-01",
      to: "2026-11-30",
    })
    expect(summary).toEqual({
      from: "2026-11-01",
      to: "2026-11-30",
      kpis: [
        { key: "sales", value: 3, delta: 2 },
        { key: "rentals", value: 5, delta: 0 },
        { key: "properties", value: 2, delta: -2 },
        { key: "clients", value: 7, delta: 7 },
      ],
    })
  })

  test("sans aucune action : quatre zéros", async () => {
    const summary = await AuditServicesImpl.getMyActivitySummary({
      from: "2026-11-16",
      to: "2026-11-22",
    })
    expect(summary.kpis.map((k) => [k.key, k.value, k.delta])).toEqual([
      ["sales", 0, 0],
      ["rentals", 0, 0],
      ["properties", 0, 0],
      ["clients", 0, 0],
    ])
  })

  test("sans plage (toute la période) : tout est compté, une seule lecture, aucun écart", async () => {
    read.countCreations.mockResolvedValue([
      { action: "client.created", category: "client", total: 12 },
    ])
    const summary = await AuditServicesImpl.getMyActivitySummary()
    expect(read.countCreations).toHaveBeenCalledTimes(1)
    expect(read.countCreations).toHaveBeenCalledWith({
      authorId: "my-employee-id",
      from: null,
      to: null,
    })
    expect(summary).toMatchObject({ from: null, to: null })
    expect(summary.kpis).toEqual([
      { key: "sales", value: 0, delta: null },
      { key: "rentals", value: 0, delta: null },
      { key: "properties", value: 0, delta: null },
      { key: "clients", value: 12, delta: null },
    ])
  })

  test("une personne sans fiche employé : quatre zéros, aucune lecture", async () => {
    accounts.requirePermission.mockResolvedValue({ employeeId: null } as never)
    const summary = await AuditServicesImpl.getMyActivitySummary({
      from: "2026-11-16",
      to: "2026-11-22",
    })
    expect(summary.kpis.every((k) => k.value === 0 && k.delta === 0)).toBe(true)
    expect(read.countCreations).not.toHaveBeenCalled()
  })
})

describe("la catégorie « privé » : lue par le seul rôle système", () => {
  const privateDetail = (): AuditLogDetailRow => ({
    ...base,
    action: "link.created",
    resource: "link",
    category: "private",
    data: {
      v: 1,
      input: { title: "Mon favori" },
      context: { linkScope: "personal" },
    },
  })

  test("la liste : un lecteur qui n'est pas le rôle système ne reçoit jamais les lignes privées (exclues avant le total)", async () => {
    await AuditServicesImpl.collections()
    expect(read.findPage.mock.calls[0][1]).toEqual({
      hiddenCategories: ["private"],
    })
  })

  test("la liste : demander la catégorie « privé » n'y change rien pour un autre que le rôle système (l'exclusion prime)", async () => {
    await AuditServicesImpl.collections({ categories: "private" })
    expect(read.findPage.mock.calls[0][0].categories).toEqual(["private"])
    expect(read.findPage.mock.calls[0][1]).toEqual({
      hiddenCategories: ["private"],
    })
  })

  test("la liste : le rôle système lit tout, rien n'est exclu", async () => {
    accounts.requirePermission.mockResolvedValue(system as never)
    await AuditServicesImpl.collections()
    expect(read.findPage.mock.calls[0][1]).toEqual({ hiddenCategories: [] })
  })

  test("le détail d'une ligne privée : introuvable pour un autre que le rôle système, comme si elle n'existait pas", async () => {
    read.findById.mockResolvedValue(privateDetail())
    await expect(AuditServicesImpl.getById("log-1")).rejects.toBeInstanceOf(
      NotFound
    )
  })

  test("le détail d'une ligne privée : le rôle système la lit", async () => {
    accounts.requirePermission.mockResolvedValue(system as never)
    read.findById.mockResolvedValue(privateDetail())
    const detail = await AuditServicesImpl.getById("log-1")
    expect(detail).toMatchObject({
      category: "private",
      action: "link.created",
      context: { linkScope: "personal" },
    })
  })

  test("le détail d'une ligne d'une autre catégorie : inchangé pour tout lecteur", async () => {
    read.findById.mockResolvedValue({
      ...base,
      data: { v: 1, changes: [{ field: "name", from: "A", to: "B" }] },
    })
    await expect(AuditServicesImpl.getById("log-1")).resolves.toBeDefined()
  })

  test("« Mes activités » : les lignes privées n'y figurent jamais, même pour le rôle système", async () => {
    accounts.requirePermission.mockResolvedValue({
      employeeId: "my-employee-id",
      role: { kind: "system" },
    } as never)
    await AuditServicesImpl.listMyActivities()
    const [query, scope] = read.findPage.mock.calls[0]
    expect(query.categories).not.toContain("private")
    expect(scope).toEqual({ hiddenCategories: [] })
    // Le profil refuse la catégorie si on la demande.
    await expect(
      AuditServicesImpl.listMyActivities({ types: ["private"] } as never)
    ).rejects.toBeInstanceOf(ValidationError)
  })
})
