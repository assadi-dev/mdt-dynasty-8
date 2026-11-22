// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { NotFound } from "@/core/http/http-errors"
import type { ClientsSqlInfer, ClientsWithCountsSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { AuditServicesImpl } from "@/features/audit/services"
import {
  ForbiddenError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

import { ClientsReadRepositoriesImpl } from "../repositories/read"
import { ClientsWriteRepositoriesImpl } from "../repositories/write"
import { ClientsServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn() },
}))
// Le journal : l'écriture est une simulation, mais `changes` et `values` sont les vraies fonctions pures, pour que ces tests
// vérifient aussi ce que le journal écrirait.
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
  ClientsReadRepositoriesImpl: {
    findById: vi.fn(),
    findByIds: vi.fn(),
    findPage: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  ClientsWriteRepositoriesImpl: {
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    setIsDeadMany: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const audit = vi.mocked(AuditServicesImpl)
const read = vi.mocked(ClientsReadRepositoriesImpl)
const write = vi.mocked(ClientsWriteRepositoriesImpl)

// La ligne qu'un repository d'écriture rend : les colonnes de la table `clients`.
const savedRow: ClientsSqlInfer = {
  id: "client-id",
  firstName: "Weston",
  lastName: "Dominic",
  phone: "555-0142",
  gender: "male",
  isDead: false,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T09:00:00Z"),
  deletedAt: null,
}

// La ligne qu'un repository de lecture rend : celle de la vue `clients_with_counts`, avec les compteurs.
const row: ClientsWithCountsSqlInfer = {
  id: "client-id",
  firstName: "Weston",
  lastName: "Dominic",
  phone: "555-0142",
  gender: "male",
  isDead: false,
  contractCount: 3,
  documentCount: 4,
  createdAt: savedRow.createdAt,
  updatedAt: savedRow.updatedAt,
}

const client = {
  id: "client-id",
  firstName: "Weston",
  lastName: "Dominic",
  phone: "555-0142",
  gender: "male",
  isDead: false,
  contractCount: 3,
  documentCount: 4,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
}

const EMPLOYEE_ID = "employee-id"

beforeEach(() => {
  vi.resetAllMocks()
  accounts.requirePermission.mockResolvedValue({
    employeeId: EMPLOYEE_ID,
  } as never)
  read.findByIds.mockResolvedValue([])
})

// Chaque méthode refuse avant de lire, d'écrire ou même de valider l'entrée.
describe.each([
  ["getById", "client:read", () => ClientsServicesImpl.getById("client-id")],
  ["collections", "client:read", () => ClientsServicesImpl.collections()],
  [
    "create",
    "client:create",
    () =>
      ClientsServicesImpl.create({
        firstName: "Weston",
        lastName: "Dominic",
        gender: "male",
      }),
  ],
  [
    "update",
    "client:update",
    () => ClientsServicesImpl.update("client-id", { isDead: true }),
  ],
  ["delete", "client:delete", () => ClientsServicesImpl.delete("client-id")],
  [
    "deleteMany",
    "client:delete",
    () => ClientsServicesImpl.deleteMany({ ids: ["client-id"] }),
  ],
  [
    "declareDeathMany",
    "client:update",
    () =>
      ClientsServicesImpl.declareDeathMany({
        ids: ["client-id"],
        isDead: true,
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
  test("renvoie le client", async () => {
    read.findById.mockResolvedValue(row)
    expect(await ClientsServicesImpl.getById("client-id")).toEqual(client)
    expect(read.findById).toHaveBeenCalledWith("client-id")
  })

  test("les compteurs de contrats et de documents sont ceux de la vue, pour la fiche comme pour la liste", async () => {
    read.findById.mockResolvedValue({
      ...row,
      contractCount: 12,
      documentCount: 0,
    })
    expect(await ClientsServicesImpl.getById("client-id")).toMatchObject({
      contractCount: 12,
      documentCount: 0,
    })

    read.findPage.mockResolvedValue({
      rows: [row, { ...row, id: "other", contractCount: 0 }],
      total: 2,
      totalPage: 1,
    })
    const page = await ClientsServicesImpl.collections()
    expect(page.items.map((c) => c.contractCount)).toEqual([3, 0])
    expect(page.items.map((c) => c.documentCount)).toEqual([4, 4])
  })

  test("un téléphone absent en base revient vide, jamais null", async () => {
    read.findById.mockResolvedValue({ ...row, phone: null })
    expect((await ClientsServicesImpl.getById("client-id")).phone).toBe("")
  })

  test("NotFound si le client n'existe pas ou est supprimé", async () => {
    read.findById.mockResolvedValue(null)
    await expect(ClientsServicesImpl.getById("nope")).rejects.toBeInstanceOf(
      NotFound
    )
  })

  test("ValidationError sur un identifiant vide : aucune lecture", async () => {
    await expect(ClientsServicesImpl.getById(" ")).rejects.toBeInstanceOf(
      ValidationError
    )
    expect(read.findById).not.toHaveBeenCalled()
  })
})

describe("collections", () => {
  test("sans argument : première page, défauts transmis au repository", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 1, totalPage: 1 })
    const page = await ClientsServicesImpl.collections()
    expect(read.findPage).toHaveBeenCalledWith({
      page: 1,
      pageSize: 25,
      orderDirection: "desc",
      orderBy: "createdAt",
      search: "",
    })
    expect(page).toEqual({
      items: [client],
      total: 1,
      page: 1,
      pageSize: 25,
      pageCount: 1,
    })
  })

  test("transmet les filtres et calcule le nombre de pages sur le total", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 41, totalPage: 3 })
    const page = await ClientsServicesImpl.collections({
      search: " dupont ",
      isDead: true,
      page: 2,
      pageSize: 20,
    })
    expect(read.findPage).toHaveBeenCalledWith(
      expect.objectContaining({
        search: "dupont",
        isDead: true,
        page: 2,
        pageSize: 20,
      })
    )
    expect(page).toMatchObject({
      total: 41,
      page: 2,
      pageSize: 20,
      pageCount: 3,
    })
  })

  test("une liste vide : zéro page", async () => {
    read.findPage.mockResolvedValue({ rows: [], total: 0, totalPage: 0 })
    expect(await ClientsServicesImpl.collections()).toMatchObject({
      items: [],
      total: 0,
      pageCount: 0,
    })
  })

  test("ValidationError sur une taille de page excessive : aucune lecture", async () => {
    await expect(
      ClientsServicesImpl.collections({ pageSize: 1000 })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findPage).not.toHaveBeenCalled()
  })
})

describe("create", () => {
  test("crée le client et le renvoie, relu avec ses compteurs", async () => {
    write.create.mockResolvedValue(savedRow)
    read.findById.mockResolvedValue({
      ...row,
      contractCount: 0,
      documentCount: 0,
    })
    const created = await ClientsServicesImpl.create({
      firstName: " Weston ",
      lastName: "Dominic",
      phone: "555-0142",
      gender: "male",
    })
    expect(write.create).toHaveBeenCalledWith({
      firstName: "Weston",
      lastName: "Dominic",
      phone: "555-0142",
      gender: "male",
      isDead: false,
    })
    expect(read.findById).toHaveBeenCalledWith("client-id")
    // Un client qu'on vient de créer n'a ni contrat ni document.
    expect(created).toEqual({ ...client, contractCount: 0, documentCount: 0 })
  })

  test("une date de création fournie (reprise de la V1) date aussi la dernière modification", async () => {
    write.create.mockResolvedValue(savedRow)
    read.findById.mockResolvedValue({
      ...row,
      contractCount: 0,
      documentCount: 0,
    })
    await ClientsServicesImpl.create({
      firstName: "Weston",
      lastName: "Dominic",
      gender: "male",
      createdAt: "2024-11-09T09:17:54.000Z",
    })
    const date = new Date("2024-11-09T09:17:54.000Z")
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({ createdAt: date, updatedAt: date })
    )
  })

  test("sans date de création, le repository n'en reçoit pas : la base date le client", async () => {
    write.create.mockResolvedValue(savedRow)
    read.findById.mockResolvedValue({
      ...row,
      contractCount: 0,
      documentCount: 0,
    })
    await ClientsServicesImpl.create({
      firstName: "Weston",
      lastName: "Dominic",
      gender: "male",
    })
    const written = write.create.mock.calls.at(-1)?.[0]
    expect(written).not.toHaveProperty("createdAt")
    expect(written).not.toHaveProperty("updatedAt")
  })

  test("une date de création invalide ou dans le futur est refusée : aucune écriture", async () => {
    for (const createdAt of ["hier", "2999-01-01T00:00:00.000Z"]) {
      await expect(
        ClientsServicesImpl.create({
          firstName: "Weston",
          lastName: "Dominic",
          gender: "male",
          createdAt,
        })
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(write.create).not.toHaveBeenCalled()
  })

  test("un téléphone vide ou absent s'écrit null en base", async () => {
    write.create.mockResolvedValue({ ...savedRow, phone: null })
    read.findById.mockResolvedValue({ ...row, phone: null })
    await ClientsServicesImpl.create({
      firstName: "Weston",
      lastName: "Dominic",
      gender: "male",
    })
    await ClientsServicesImpl.create({
      firstName: "Weston",
      lastName: "Dominic",
      gender: "male",
      phone: "  ",
    })
    expect(write.create).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ phone: null })
    )
    expect(write.create).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ phone: null })
    )
  })

  test("ValidationError : aucune écriture", async () => {
    await expect(
      ClientsServicesImpl.create({
        firstName: "",
        lastName: "Dominic",
        gender: "male",
      })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.create).not.toHaveBeenCalled()
  })
})

describe("update", () => {
  test("ne transmet que les champs envoyés", async () => {
    write.update.mockResolvedValue({ ...savedRow, isDead: true })
    read.findById.mockResolvedValue({ ...row, isDead: true })
    const updated = await ClientsServicesImpl.update("client-id", {
      isDead: true,
    })
    expect(write.update).toHaveBeenCalledWith("client-id", { isDead: true })
    expect(updated.isDead).toBe(true)
  })

  test("le client modifié est relu avec ses compteurs de contrats", async () => {
    write.update.mockResolvedValue(savedRow)
    read.findById.mockResolvedValue(row)
    const updated = await ClientsServicesImpl.update("client-id", {
      firstName: "Weston",
    })
    expect(read.findById).toHaveBeenCalledWith("client-id")
    expect(updated).toMatchObject({ contractCount: 3, documentCount: 4 })
  })

  test("un téléphone vide efface le numéro (null)", async () => {
    write.update.mockResolvedValue({ ...savedRow, phone: null })
    read.findById.mockResolvedValue({ ...row, phone: null })
    await ClientsServicesImpl.update("client-id", { phone: "" })
    expect(write.update).toHaveBeenCalledWith("client-id", { phone: null })
  })

  test("NotFound si le client n'existe pas ou est supprimé : aucune écriture", async () => {
    read.findById.mockResolvedValue(null)
    await expect(
      ClientsServicesImpl.update("nope", { isDead: true })
    ).rejects.toBeInstanceOf(NotFound)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("NotFound si le client est supprimé entre la lecture et l'écriture", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue(null)
    await expect(
      ClientsServicesImpl.update("client-id", { isDead: true })
    ).rejects.toBeInstanceOf(NotFound)
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("NotFound si le client est supprimé entre l'écriture et la relecture", async () => {
    read.findById.mockResolvedValueOnce(row).mockResolvedValueOnce(null)
    write.update.mockResolvedValue(savedRow)
    await expect(
      ClientsServicesImpl.update("client-id", { isDead: true })
    ).rejects.toBeInstanceOf(NotFound)
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("ValidationError sur une modification vide ou un identifiant vide : aucune écriture", async () => {
    await expect(
      ClientsServicesImpl.update("client-id", {})
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      ClientsServicesImpl.update(" ", { isDead: true })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.update).not.toHaveBeenCalled()
  })
})

describe("delete", () => {
  test("supprime le client", async () => {
    read.findById.mockResolvedValue(row)
    write.delete.mockResolvedValue(true)
    await expect(
      ClientsServicesImpl.delete("client-id")
    ).resolves.toBeUndefined()
    expect(write.delete).toHaveBeenCalledWith("client-id")
  })

  test("NotFound si le client n'existe pas ou est déjà supprimé : aucune écriture", async () => {
    read.findById.mockResolvedValue(null)
    await expect(ClientsServicesImpl.delete("nope")).rejects.toBeInstanceOf(
      NotFound
    )
    expect(write.delete).not.toHaveBeenCalled()
  })

  test("NotFound si le client est supprimé entre la lecture et l'écriture : rien n'est journalisé", async () => {
    read.findById.mockResolvedValue(row)
    write.delete.mockResolvedValue(false)
    await expect(
      ClientsServicesImpl.delete("client-id")
    ).rejects.toBeInstanceOf(NotFound)
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("ValidationError sur un identifiant vide : aucune écriture", async () => {
    await expect(ClientsServicesImpl.delete("")).rejects.toBeInstanceOf(
      ValidationError
    )
    expect(write.delete).not.toHaveBeenCalled()
  })
})

describe("deleteMany", () => {
  test("résultat client par client : les supprimés en success, les autres en fail avec leur raison", async () => {
    write.deleteMany.mockResolvedValue(["a", "b"])
    expect(
      await ClientsServicesImpl.deleteMany({ ids: ["a", "inconnu", "b"] })
    ).toEqual({
      success: ["a", "b"],
      fail: [{ id: "inconnu", reason: "Client introuvable." }],
    })
    expect(write.deleteMany).toHaveBeenCalledWith(["a", "inconnu", "b"])
  })

  test("tout supprimé : fail est vide", async () => {
    write.deleteMany.mockResolvedValue(["a", "b"])
    expect(await ClientsServicesImpl.deleteMany({ ids: ["a", "b"] })).toEqual({
      success: ["a", "b"],
      fail: [],
    })
  })

  test("aucun client trouvé : tout en fail, sans erreur", async () => {
    write.deleteMany.mockResolvedValue([])
    expect(await ClientsServicesImpl.deleteMany({ ids: ["a", "b"] })).toEqual({
      success: [],
      fail: [
        { id: "a", reason: "Client introuvable." },
        { id: "b", reason: "Client introuvable." },
      ],
    })
  })

  test("les deux listes gardent l'ordre de la demande, quel que soit l'ordre de la base", async () => {
    write.deleteMany.mockResolvedValue(["c", "a"])
    const result = await ClientsServicesImpl.deleteMany({
      ids: ["a", "b", "c", "d"],
    })
    expect(result.success).toEqual(["a", "c"])
    expect(result.fail.map(({ id }) => id)).toEqual(["b", "d"])
  })

  test("un identifiant en double n'est transmis qu'une fois", async () => {
    write.deleteMany.mockResolvedValue(["a"])
    expect(await ClientsServicesImpl.deleteMany({ ids: ["a", "a"] })).toEqual({
      success: ["a"],
      fail: [],
    })
    expect(write.deleteMany).toHaveBeenCalledWith(["a"])
  })

  test("ValidationError sur une sélection vide : aucune écriture", async () => {
    await expect(
      ClientsServicesImpl.deleteMany({ ids: [] })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.deleteMany).not.toHaveBeenCalled()
  })
})

describe("declareDeathMany", () => {
  test("pose l'état demandé sur les clients ; résultat client par client avec la raison des échecs", async () => {
    write.setIsDeadMany.mockResolvedValue(["a", "b"])
    expect(
      await ClientsServicesImpl.declareDeathMany({
        ids: ["a", "inconnu", "b"],
        isDead: true,
      })
    ).toEqual({
      success: ["a", "b"],
      fail: [{ id: "inconnu", reason: "Client introuvable." }],
    })
    expect(write.setIsDeadMany).toHaveBeenCalledWith(
      ["a", "inconnu", "b"],
      true
    )
  })

  test("`isDead: false` retire le décès", async () => {
    write.setIsDeadMany.mockResolvedValue(["a"])
    expect(
      await ClientsServicesImpl.declareDeathMany({ ids: ["a"], isDead: false })
    ).toEqual({ success: ["a"], fail: [] })
    expect(write.setIsDeadMany).toHaveBeenCalledWith(["a"], false)
  })

  test("aucun client trouvé : tout en fail, sans erreur", async () => {
    write.setIsDeadMany.mockResolvedValue([])
    expect(
      await ClientsServicesImpl.declareDeathMany({
        ids: ["a", "b"],
        isDead: true,
      })
    ).toEqual({
      success: [],
      fail: [
        { id: "a", reason: "Client introuvable." },
        { id: "b", reason: "Client introuvable." },
      ],
    })
  })

  test("les deux listes gardent l'ordre de la demande, quel que soit l'ordre de la base", async () => {
    write.setIsDeadMany.mockResolvedValue(["c", "a"])
    const result = await ClientsServicesImpl.declareDeathMany({
      ids: ["a", "b", "c", "d"],
      isDead: true,
    })
    expect(result.success).toEqual(["a", "c"])
    expect(result.fail.map(({ id }) => id)).toEqual(["b", "d"])
  })

  test("un identifiant en double n'est transmis qu'une fois", async () => {
    write.setIsDeadMany.mockResolvedValue(["a"])
    await ClientsServicesImpl.declareDeathMany({
      ids: ["a", "a"],
      isDead: true,
    })
    expect(write.setIsDeadMany).toHaveBeenCalledWith(["a"], true)
  })

  test("ValidationError sur une sélection vide ou un état manquant : aucune écriture", async () => {
    await expect(
      ClientsServicesImpl.declareDeathMany({ ids: [], isDead: true })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      ClientsServicesImpl.declareDeathMany({
        ids: ["a"],
      } as unknown as Parameters<
        typeof ClientsServicesImpl.declareDeathMany
      >[0])
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.setIsDeadMany).not.toHaveBeenCalled()
  })
})

// Le journal d'audit (`decisions/historique-des-actions.md`) : chaque écriture réussie laisse une ligne ; un refus, un échec ou une
// modification sans effet n'en laissent aucune. `changes` et `values` sont les vraies fonctions : on lit ce que le journal écrirait.
describe("journal d'audit", () => {
  const newRow = { ...row, contractCount: 0, documentCount: 0 }

  describe("create", () => {
    test("écrit client.created : l'auteur, le nom figé, le téléphone cherchable et la saisie", async () => {
      write.create.mockResolvedValue(savedRow)
      read.findById.mockResolvedValue(newRow)
      await ClientsServicesImpl.create({
        firstName: "Weston",
        lastName: "Dominic",
        phone: "555-0142",
        gender: "male",
      })
      expect(audit.record).toHaveBeenCalledTimes(1)
      expect(audit.record).toHaveBeenCalledWith({
        authorId: EMPLOYEE_ID,
        action: "client.created",
        targetId: "client-id",
        targetLabel: "Weston Dominic",
        searchTerms: ["555-0142"],
        data: {
          input: {
            firstName: "Weston",
            lastName: "Dominic",
            phone: "555-0142",
            gender: "male",
            isDead: false,
          },
        },
      })
    })

    test("sans téléphone : ni terme de recherche, ni champ dans la saisie", async () => {
      write.create.mockResolvedValue({ ...savedRow, phone: null })
      read.findById.mockResolvedValue({ ...newRow, phone: null })
      await ClientsServicesImpl.create({
        firstName: "Weston",
        lastName: "Dominic",
        gender: "male",
      })
      const [event] = audit.record.mock.calls[0]
      expect(event.searchTerms).toEqual([])
      expect(event.data?.input).not.toHaveProperty("phone")
    })

    test("un compte sans fiche employé écrit quand même, sans auteur", async () => {
      accounts.requirePermission.mockResolvedValue({
        employeeId: null,
      } as never)
      write.create.mockResolvedValue(savedRow)
      read.findById.mockResolvedValue(newRow)
      await ClientsServicesImpl.create({
        firstName: "Weston",
        lastName: "Dominic",
        gender: "male",
      })
      expect(audit.record.mock.calls[0][0].authorId).toBeNull()
    })

    test("une saisie refusée n'écrit rien", async () => {
      await expect(
        ClientsServicesImpl.create({
          firstName: "",
          lastName: "Dominic",
          gender: "male",
        })
      ).rejects.toBeInstanceOf(ValidationError)
      expect(audit.record).not.toHaveBeenCalled()
    })
  })

  describe("update", () => {
    test("écrit client.updated avec l'ancien et le nouveau de chaque champ modifié", async () => {
      read.findById
        .mockResolvedValueOnce(row)
        .mockResolvedValueOnce({ ...row, phone: "555-0199" })
      write.update.mockResolvedValue({ ...savedRow, phone: "555-0199" })
      await ClientsServicesImpl.update("client-id", { phone: "555-0199" })
      expect(audit.record).toHaveBeenCalledTimes(1)
      expect(audit.record).toHaveBeenCalledWith({
        authorId: EMPLOYEE_ID,
        action: "client.updated",
        targetId: "client-id",
        targetLabel: "Weston Dominic",
        searchTerms: ["555-0199"],
        data: {
          changes: [{ field: "phone", from: "555-0142", to: "555-0199" }],
        },
      })
    })

    test("un client renommé garde son ancien nom parmi les termes de recherche", async () => {
      read.findById
        .mockResolvedValueOnce(row)
        .mockResolvedValueOnce({ ...row, firstName: "Wes" })
      write.update.mockResolvedValue({ ...savedRow, firstName: "Wes" })
      await ClientsServicesImpl.update("client-id", { firstName: "Wes" })
      expect(audit.record.mock.calls[0][0]).toMatchObject({
        targetLabel: "Wes Dominic",
        searchTerms: ["555-0142", "Weston Dominic"],
        data: {
          changes: [{ field: "firstName", from: "Weston", to: "Wes" }],
        },
      })
    })

    test("plusieurs champs : tous sont dans les changements, dans l'ordre du catalogue", async () => {
      read.findById
        .mockResolvedValueOnce(row)
        .mockResolvedValueOnce({ ...row, gender: "female", isDead: true })
      write.update.mockResolvedValue({
        ...savedRow,
        gender: "female",
        isDead: true,
      })
      await ClientsServicesImpl.update("client-id", {
        isDead: true,
        gender: "female",
      })
      expect(audit.record.mock.calls[0][0].data?.changes).toEqual([
        { field: "gender", from: "male", to: "female" },
        { field: "isDead", from: false, to: true },
      ])
    })

    test("renvoyer les mêmes valeurs n'écrit aucune ligne", async () => {
      read.findById.mockResolvedValue(row)
      write.update.mockResolvedValue(savedRow)
      await ClientsServicesImpl.update("client-id", {
        firstName: " Weston ",
        phone: "555-0142",
        isDead: false,
      })
      expect(audit.record).not.toHaveBeenCalled()
    })

    test("vider un téléphone que le client n'a pas n'est pas une modification", async () => {
      read.findById.mockResolvedValue({ ...row, phone: null })
      write.update.mockResolvedValue({ ...savedRow, phone: null })
      await ClientsServicesImpl.update("client-id", { phone: "" })
      expect(audit.record).not.toHaveBeenCalled()
    })

    test("effacer le téléphone d'un client qui en avait un l'écrit : l'ancien numéro, puis rien", async () => {
      read.findById
        .mockResolvedValueOnce(row)
        .mockResolvedValueOnce({ ...row, phone: null })
      write.update.mockResolvedValue({ ...savedRow, phone: null })
      await ClientsServicesImpl.update("client-id", { phone: "" })
      expect(audit.record.mock.calls[0][0].data?.changes).toEqual([
        { field: "phone", from: "555-0142", to: null },
      ])
    })
  })

  describe("delete", () => {
    test("écrit client.deleted avec l'instantané du client supprimé", async () => {
      read.findById.mockResolvedValue(row)
      write.delete.mockResolvedValue(true)
      await ClientsServicesImpl.delete("client-id")
      expect(audit.record).toHaveBeenCalledTimes(1)
      expect(audit.record).toHaveBeenCalledWith({
        authorId: EMPLOYEE_ID,
        action: "client.deleted",
        targetId: "client-id",
        targetLabel: "Weston Dominic",
        searchTerms: ["555-0142"],
        data: {
          snapshot: {
            firstName: "Weston",
            lastName: "Dominic",
            phone: "555-0142",
            gender: "male",
            isDead: false,
          },
        },
      })
    })

    test("l'instantané ne porte pas les compteurs de la vue", async () => {
      read.findById.mockResolvedValue(row)
      write.delete.mockResolvedValue(true)
      await ClientsServicesImpl.delete("client-id")
      const snapshot = audit.record.mock.calls[0][0].data?.snapshot
      expect(snapshot).not.toHaveProperty("contractCount")
      expect(snapshot).not.toHaveProperty("documentCount")
    })
  })

  describe("deleteMany", () => {
    const rows = ["a", "b", "c"].map((id) => ({
      ...row,
      id,
      firstName: `Prénom ${id}`,
    }))

    test("une ligne par client réellement supprimé, dans l'ordre de la demande", async () => {
      // La base rend les clients et les ids supprimés dans son ordre, pas dans celui de la demande.
      read.findByIds.mockResolvedValue([rows[2], rows[0], rows[1]])
      write.deleteMany.mockResolvedValue(["c", "a"])
      await ClientsServicesImpl.deleteMany({ ids: ["a", "b", "c", "d"] })
      expect(read.findByIds).toHaveBeenCalledWith(["a", "b", "c", "d"])
      expect(audit.recordMany).toHaveBeenCalledTimes(1)
      const events = audit.recordMany.mock.calls[0][0]
      expect(events.map((event) => event.targetId)).toEqual(["a", "c"])
      expect(events.map((event) => event.action)).toEqual([
        "client.deleted",
        "client.deleted",
      ])
      expect(events[0]).toMatchObject({
        authorId: EMPLOYEE_ID,
        targetLabel: "Prénom a Dominic",
        data: { snapshot: { firstName: "Prénom a" } },
      })
    })

    test("aucun client supprimé : aucune ligne", async () => {
      read.findByIds.mockResolvedValue(rows)
      write.deleteMany.mockResolvedValue([])
      await ClientsServicesImpl.deleteMany({ ids: ["a", "b"] })
      expect(audit.recordMany).toHaveBeenCalledWith([])
    })

    test("un client supprimé entre la lecture et l'écriture n'a pas de ligne", async () => {
      // Lu `a` seulement ; l'écriture a supprimé `a` et `b` (`b` est arrivé entre-temps) : on n'écrit que ce qu'on a vu.
      read.findByIds.mockResolvedValue([rows[0]])
      write.deleteMany.mockResolvedValue(["a", "b"])
      await ClientsServicesImpl.deleteMany({ ids: ["a", "b"] })
      expect(
        audit.recordMany.mock.calls[0][0].map((event) => event.targetId)
      ).toEqual(["a"])
    })
  })

  describe("declareDeathMany", () => {
    const rows = [
      { ...row, id: "a", isDead: false },
      { ...row, id: "b", isDead: true },
      { ...row, id: "c", isDead: false },
    ]

    test("une ligne client.updated par client dont l'état change", async () => {
      read.findByIds.mockResolvedValue(rows)
      write.setIsDeadMany.mockResolvedValue(["a", "b"])
      await ClientsServicesImpl.declareDeathMany({
        ids: ["a", "b", "c"],
        isDead: true,
      })
      const events = audit.recordMany.mock.calls[0][0]
      // `b` l'était déjà (pas un échec, pas une modification) ; `c` n'a pas été traité.
      expect(events.map((event) => event.targetId)).toEqual(["a"])
      expect(events[0]).toMatchObject({
        authorId: EMPLOYEE_ID,
        action: "client.updated",
        data: { changes: [{ field: "isDead", from: false, to: true }] },
      })
    })

    test("retirer le décès s'écrit de même, dans l'autre sens", async () => {
      read.findByIds.mockResolvedValue(rows)
      write.setIsDeadMany.mockResolvedValue(["b"])
      await ClientsServicesImpl.declareDeathMany({ ids: ["b"], isDead: false })
      expect(audit.recordMany.mock.calls[0][0][0].data?.changes).toEqual([
        { field: "isDead", from: true, to: false },
      ])
    })
  })

  test("sans permission, rien n'est lu ni journalisé", async () => {
    accounts.requirePermission.mockRejectedValue(new ForbiddenError("client"))
    await expect(
      ClientsServicesImpl.deleteMany({ ids: ["a"] })
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(read.findByIds).not.toHaveBeenCalled()
    expect(audit.recordMany).not.toHaveBeenCalled()
  })
})
