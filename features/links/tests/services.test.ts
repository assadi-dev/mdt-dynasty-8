// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { NotFound } from "@/core/http/http-errors"
import type { BookmarksSqlInfer } from "@/db/schemas"
import type { CurrentUser } from "@/features/accounts/dto/schema"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { AuditServicesImpl } from "@/features/audit/services"
import type { Permission } from "@/features/roles/entities/permissions"
import { Forbidden } from "@/core/http/http-errors"
import { ForbiddenError, ValidationError } from "@/lib/errors"

import { LinksReadRepositoriesImpl } from "../repositories/read"
import { LinksWriteRepositoriesImpl } from "../repositories/write"
import { LinksServicesImpl } from "../services"

vi.mock("@/core/env", () => ({
  ENV: { BETTER_AUTH_URL: "https://bo.dynasty8.fr" },
}))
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
  LinksReadRepositoriesImpl: {
    findVisibleById: vi.fn(),
    findVisibleByIds: vi.fn(),
    findPage: vi.fn(),
    findFramePolicy: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  LinksWriteRepositoriesImpl: {
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const audit = vi.mocked(AuditServicesImpl)
const read = vi.mocked(LinksReadRepositoriesImpl)
const write = vi.mocked(LinksWriteRepositoriesImpl)

const EMPLOYEE: Permission[] = [
  "link:read",
  "link:create",
  "link:update",
  "link:delete",
]
const DIRECTION: Permission[] = [...EMPLOYEE, "link:publish"]

const userWith = (
  permissions: Permission[],
  employeeId: string | null = "employee-id"
): CurrentUser => ({
  id: "user-id",
  name: "Marc Dupont",
  email: "marc.dupont@dynasty8.us",
  employeeId,
  role: {
    id: "role-id",
    name: "Employé",
    level: 2,
    kind: "default",
    permissions,
  },
})

const row = (fields: Partial<BookmarksSqlInfer> = {}): BookmarksSqlInfer => ({
  id: "link-id",
  title: "Procédures de l'agence",
  description: null,
  url: "https://docs.dynasty8.fr/procedures",
  isPublic: false,
  employeeId: "employee-id",
  createdAt: new Date("2026-10-23T10:00:00Z"),
  updatedAt: new Date("2026-10-23T10:00:00Z"),
  deletedAt: null,
  ...fields,
})

const signIn = (permissions: Permission[]) =>
  accounts.requirePermission.mockResolvedValue(userWith(permissions))

beforeEach(() => {
  vi.resetAllMocks()
})

describe("getById", () => {
  test("rend un lien visible, description absente en texte vide", async () => {
    signIn(EMPLOYEE)
    read.findVisibleById.mockResolvedValue(row())
    const link = await LinksServicesImpl.getById("link-id")
    expect(accounts.requirePermission).toHaveBeenCalledWith("link:read")
    expect(read.findVisibleById).toHaveBeenCalledWith("link-id", "employee-id")
    expect(link.description).toBe("")
  })

  test("un lien invisible (personnel d'un autre) est introuvable", async () => {
    signIn(EMPLOYEE)
    read.findVisibleById.mockResolvedValue(null)
    await expect(LinksServicesImpl.getById("link-id")).rejects.toBeInstanceOf(
      NotFound
    )
  })
})

describe("collections", () => {
  test("lit la page des liens visibles par l'utilisateur", async () => {
    signIn(EMPLOYEE)
    read.findPage.mockResolvedValue({ rows: [row()], total: 1 })
    const page = await LinksServicesImpl.collections({ search: "procédures" })
    expect(read.findPage).toHaveBeenCalledWith(
      expect.objectContaining({ search: "procédures", page: 1 }),
      "employee-id"
    )
    expect(page).toMatchObject({ total: 1, page: 1, pageCount: 1 })
  })

  test("refuse un tri inconnu", async () => {
    signIn(EMPLOYEE)
    await expect(
      LinksServicesImpl.collections({ orderBy: "url" as never })
    ).rejects.toBeInstanceOf(ValidationError)
  })
})

describe("create", () => {
  const dto = { title: "Règlement", url: "https://flashbackwl.fr/reglement" }

  test("un employé ajoute un lien personnel, dont il est l'auteur", async () => {
    signIn(EMPLOYEE)
    write.create.mockResolvedValue(row())
    await LinksServicesImpl.create(dto)
    expect(write.create).toHaveBeenCalledWith({
      ...dto,
      description: null,
      isPublic: false,
      employeeId: "employee-id",
    })
  })

  test("un lien vers une page de l'application est enregistré tel quel", async () => {
    signIn(EMPLOYEE)
    write.create.mockResolvedValue(row({ url: "/properties?limit=25" }))
    await LinksServicesImpl.create({
      title: "Biens",
      url: "/properties?limit=25",
    })
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({ url: "/properties?limit=25" })
    )
  })

  test("un chemin qui sortirait de l'application est refusé", async () => {
    signIn(EMPLOYEE)
    await expect(
      LinksServicesImpl.create({ title: "Piège", url: "//evil.fr" })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.create).not.toHaveBeenCalled()
  })

  test("un compte sans fiche employé n'ajoute pas de lien", async () => {
    accounts.requirePermission.mockResolvedValue(userWith(EMPLOYEE, null))
    await expect(LinksServicesImpl.create(dto)).rejects.toBeInstanceOf(
      Forbidden
    )
    expect(write.create).not.toHaveBeenCalled()
  })

  test("un employé ne publie pas", async () => {
    signIn(EMPLOYEE)
    await expect(
      LinksServicesImpl.create({ ...dto, isPublic: true })
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(write.create).not.toHaveBeenCalled()
  })

  test("la direction publie", async () => {
    signIn(DIRECTION)
    write.create.mockResolvedValue(row({ isPublic: true }))
    const link = await LinksServicesImpl.create({ ...dto, isPublic: true })
    expect(link.isPublic).toBe(true)
  })
})

describe("update", () => {
  test("un employé modifie son lien personnel", async () => {
    signIn(EMPLOYEE)
    read.findVisibleById.mockResolvedValue(row())
    write.update.mockResolvedValue(row({ title: "Nouveau" }))
    await LinksServicesImpl.update("link-id", {
      title: "Nouveau",
      description: "",
    })
    expect(write.update).toHaveBeenCalledWith("link-id", {
      title: "Nouveau",
      description: null,
    })
  })

  test("un employé ne modifie pas un lien public", async () => {
    signIn(EMPLOYEE)
    read.findVisibleById.mockResolvedValue(row({ isPublic: true }))
    await expect(
      LinksServicesImpl.update("link-id", { title: "Nouveau" })
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("un employé ne change pas la visibilité de son lien", async () => {
    signIn(EMPLOYEE)
    read.findVisibleById.mockResolvedValue(row())
    await expect(
      LinksServicesImpl.update("link-id", { isPublic: false })
    ).rejects.toBeInstanceOf(ForbiddenError)
  })

  test("la direction modifie un lien public", async () => {
    signIn(DIRECTION)
    read.findVisibleById.mockResolvedValue(row({ isPublic: true }))
    write.update.mockResolvedValue(row({ isPublic: false }))
    await LinksServicesImpl.update("link-id", { isPublic: false })
    expect(write.update).toHaveBeenCalledWith("link-id", { isPublic: false })
  })
})

describe("delete", () => {
  test("un employé supprime son lien personnel", async () => {
    signIn(EMPLOYEE)
    read.findVisibleById.mockResolvedValue(row())
    write.delete.mockResolvedValue(true)
    await LinksServicesImpl.delete("link-id")
    expect(accounts.requirePermission).toHaveBeenCalledWith("link:delete")
    expect(write.delete).toHaveBeenCalledWith("link-id")
  })

  test("un employé ne supprime pas un lien public", async () => {
    signIn(EMPLOYEE)
    read.findVisibleById.mockResolvedValue(row({ isPublic: true }))
    await expect(LinksServicesImpl.delete("link-id")).rejects.toBeInstanceOf(
      ForbiddenError
    )
  })

  test("un lien déjà supprimé est introuvable", async () => {
    signIn(DIRECTION)
    read.findVisibleById.mockResolvedValue(row())
    write.delete.mockResolvedValue(false)
    await expect(LinksServicesImpl.delete("link-id")).rejects.toBeInstanceOf(
      NotFound
    )
  })
})

describe("deleteMany", () => {
  const personalRow = (id: string) => row({ id, isPublic: false })
  // Un lien de l'agence : l'auteur n'y change rien.
  const agencyRow = (id: string, employeeId = "other-employee-id") =>
    row({ id, isPublic: true, employeeId })
  const AGENCY_REASON =
    "Supprimer un lien de l'agence demande la permission de publier."

  test("un employé supprime ses liens personnels, avec sa fiche pour seule portée", async () => {
    signIn(EMPLOYEE)
    read.findVisibleByIds.mockResolvedValue([
      personalRow("a"),
      personalRow("b"),
    ])
    write.deleteMany.mockResolvedValue(["a", "b"])

    const result = await LinksServicesImpl.deleteMany({ ids: ["a", "b", "a"] })

    expect(accounts.requirePermission).toHaveBeenCalledWith("link:delete")
    expect(read.findVisibleByIds).toHaveBeenCalledWith(
      ["a", "b"],
      "employee-id"
    )
    expect(write.deleteMany).toHaveBeenCalledWith(["a", "b"], {
      employeeId: "employee-id",
      publicLinks: false,
    })
    expect(result).toEqual({ success: ["a", "b"], fail: [] })
  })

  test("avec link:publish, les liens de l'agence se suppriment aussi, quel qu'en soit l'auteur", async () => {
    signIn(DIRECTION)
    read.findVisibleByIds.mockResolvedValue([
      agencyRow("others"),
      agencyRow("mine", "employee-id"),
      personalRow("own"),
    ])
    write.deleteMany.mockResolvedValue(["others", "mine", "own"])

    const result = await LinksServicesImpl.deleteMany({
      ids: ["others", "mine", "own"],
    })

    expect(write.deleteMany).toHaveBeenCalledWith(["others", "mine", "own"], {
      employeeId: "employee-id",
      publicLinks: true,
    })
    expect(result).toEqual({ success: ["others", "mine", "own"], fail: [] })
  })

  test("sans link:publish, un lien de l'agence est ignoré, même s'il en est l'auteur", async () => {
    signIn(EMPLOYEE)
    read.findVisibleByIds.mockResolvedValue([
      agencyRow("mine", "employee-id"),
      personalRow("own"),
    ])
    write.deleteMany.mockResolvedValue(["own"])

    const result = await LinksServicesImpl.deleteMany({ ids: ["mine", "own"] })

    expect(write.deleteMany).toHaveBeenCalledWith(["own"], {
      employeeId: "employee-id",
      publicLinks: false,
    })
    expect(result.success).toEqual(["own"])
    expect(result.fail).toEqual([{ id: "mine", reason: AGENCY_REASON }])
  })

  test("des liens de l'agence seulement, sans link:publish : rien n'est écrit", async () => {
    signIn(EMPLOYEE)
    read.findVisibleByIds.mockResolvedValue([agencyRow("a")])

    const result = await LinksServicesImpl.deleteMany({ ids: ["a"] })

    expect(write.deleteMany).not.toHaveBeenCalled()
    expect(result).toEqual({
      success: [],
      fail: [{ id: "a", reason: AGENCY_REASON }],
    })
  })

  test("un compte sans fiche employé, avec link:publish, supprime les liens de l'agence seulement", async () => {
    accounts.requirePermission.mockResolvedValue(userWith(DIRECTION, null))
    read.findVisibleByIds.mockResolvedValue([agencyRow("others")])
    write.deleteMany.mockResolvedValue(["others"])

    const result = await LinksServicesImpl.deleteMany({ ids: ["others"] })

    expect(read.findVisibleByIds).toHaveBeenCalledWith(["others"], null)
    expect(write.deleteMany).toHaveBeenCalledWith(["others"], {
      employeeId: null,
      publicLinks: true,
    })
    expect(result.success).toEqual(["others"])
  })

  test("un compte sans fiche employé et sans link:publish ne supprime rien", async () => {
    accounts.requirePermission.mockResolvedValue(userWith(EMPLOYEE, null))
    read.findVisibleByIds.mockResolvedValue([agencyRow("others")])

    const result = await LinksServicesImpl.deleteMany({ ids: ["a", "others"] })

    expect(write.deleteMany).not.toHaveBeenCalled()
    expect(result.success).toEqual([])
    expect(result.fail).toHaveLength(2)
  })

  test("un id inconnu ou invisible (lien d'un autre) est introuvable, sans gêner les autres", async () => {
    signIn(EMPLOYEE)
    read.findVisibleByIds.mockResolvedValue([personalRow("own")])
    write.deleteMany.mockResolvedValue(["own"])

    const result = await LinksServicesImpl.deleteMany({
      ids: ["ghost", "own", "other"],
    })

    expect(result.success).toEqual(["own"])
    expect(result.fail).toEqual([
      { id: "ghost", reason: "Lien introuvable." },
      { id: "other", reason: "Lien introuvable." },
    ])
  })

  test("un lien supprimé entre-temps par un autre appel est un échec, pas une erreur", async () => {
    signIn(EMPLOYEE)
    read.findVisibleByIds.mockResolvedValue([personalRow("a")])
    write.deleteMany.mockResolvedValue([])

    const result = await LinksServicesImpl.deleteMany({ ids: ["a"] })

    expect(result).toEqual({
      success: [],
      fail: [{ id: "a", reason: "Lien introuvable." }],
    })
  })

  test("sans link:delete : refusé avant toute lecture", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("link:delete")
    )
    await expect(
      LinksServicesImpl.deleteMany({ ids: ["a"] })
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(read.findVisibleByIds).not.toHaveBeenCalled()
  })

  test("une sélection vide est invalide", async () => {
    signIn(EMPLOYEE)
    await expect(
      LinksServicesImpl.deleteMany({ ids: [] })
    ).rejects.toBeInstanceOf(ValidationError)
  })
})

describe("frame", () => {
  const frameOf = async (
    policy: Partial<{
      xFrameOptions: string
      contentSecurityPolicy: string
    }> | null
  ) => {
    signIn(EMPLOYEE)
    read.findVisibleById.mockResolvedValue(row())
    read.findFramePolicy.mockResolvedValue(
      policy && {
        xFrameOptions: policy.xFrameOptions ?? null,
        contentSecurityPolicy: policy.contentSecurityPolicy ?? null,
      }
    )
    return (await LinksServicesImpl.frame("link-id")).status
  }

  test("une adresse http:// n'est pas interrogée", async () => {
    signIn(EMPLOYEE)
    read.findVisibleById.mockResolvedValue(
      row({ url: "http://calc.lsbank.us" })
    )
    expect((await LinksServicesImpl.frame("link-id")).status).toBe("insecure")
    expect(read.findFramePolicy).not.toHaveBeenCalled()
  })

  test("une page de l'application s'ouvre directement : rien à vérifier", async () => {
    signIn(EMPLOYEE)
    read.findVisibleById.mockResolvedValue(
      row({ url: "/properties?category=Appartement" })
    )
    expect((await LinksServicesImpl.frame("link-id")).status).toBe("internal")
    expect(read.findFramePolicy).not.toHaveBeenCalled()
  })

  test("sans en-tête, la page s'affiche", async () => {
    expect(await frameOf({})).toBe("embeddable")
  })

  test("une page qui ne répond pas reste à essayer", async () => {
    expect(await frameOf(null)).toBe("unreachable")
  })

  test.each(["DENY", "SAMEORIGIN", "ALLOW-FROM https://bo.dynasty8.fr"])(
    "X-Frame-Options %s refuse l'affichage",
    async (xFrameOptions) => {
      expect(await frameOf({ xFrameOptions })).toBe("refused")
    }
  )

  test.each([
    ["frame-ancestors 'none'", "refused"],
    ["frame-ancestors 'self'", "refused"],
    ["default-src 'self'; frame-ancestors 'self' https://autre.fr", "refused"],
    ["frame-ancestors *", "embeddable"],
    ["frame-ancestors https:", "embeddable"],
    ["frame-ancestors https://bo.dynasty8.fr", "embeddable"],
    ["frame-ancestors *.dynasty8.fr", "embeddable"],
    ["default-src 'self'", "embeddable"],
  ])("CSP « %s » → %s", async (contentSecurityPolicy, status) => {
    expect(await frameOf({ contentSecurityPolicy })).toBe(status)
  })

  test("frame-ancestors prime sur X-Frame-Options", async () => {
    expect(
      await frameOf({
        xFrameOptions: "SAMEORIGIN",
        contentSecurityPolicy: "frame-ancestors *",
      })
    ).toBe("embeddable")
  })
})

describe("journal d'audit", () => {
  const URL_OF_ROW = "https://docs.dynasty8.fr/procedures"

  test("un favori personnel ajouté : la saisie, la portée « personnel » (catégorie privée), l'adresse cherchable", async () => {
    signIn(EMPLOYEE)
    write.create.mockResolvedValue(row())
    await LinksServicesImpl.create({
      title: "Procédures de l'agence",
      url: URL_OF_ROW,
    })
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "employee-id",
      action: "link.created",
      targetId: "link-id",
      targetLabel: "Procédures de l'agence",
      searchTerms: [URL_OF_ROW],
      data: {
        input: {
          title: "Procédures de l'agence",
          url: URL_OF_ROW,
          isPublic: false,
        },
        context: { linkScope: "personal" },
      },
    })
  })

  test("un lien de l'agence ajouté : la portée « agence »", async () => {
    signIn(DIRECTION)
    write.create.mockResolvedValue(row({ isPublic: true }))
    await LinksServicesImpl.create({
      title: "Procédures de l'agence",
      url: URL_OF_ROW,
      isPublic: true,
    })
    const [event] = audit.record.mock.calls[0]
    expect(event.data?.context).toEqual({ linkScope: "agency" })
    expect(event.data?.input).toMatchObject({ isPublic: true })
  })

  test("modification d'un favori : l'ancien et le nouveau titre, l'ancien reste cherchable, portée « personnel »", async () => {
    signIn(EMPLOYEE)
    read.findVisibleById.mockResolvedValue(row())
    write.update.mockResolvedValue(
      row({ title: "Nouveau", description: "Une ligne" })
    )
    await LinksServicesImpl.update("link-id", {
      title: "Nouveau",
      description: "Une ligne",
    })
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "employee-id",
      action: "link.updated",
      targetId: "link-id",
      targetLabel: "Nouveau",
      searchTerms: [URL_OF_ROW, "Procédures de l'agence"],
      data: {
        changes: [
          { field: "title", from: "Procédures de l'agence", to: "Nouveau" },
          { field: "description", from: null, to: "Une ligne" },
        ],
        context: { linkScope: "personal" },
      },
    })
  })

  test("rendre un favori public : il devient un lien de l'agence (portée « agence »), le champ « Lien de l'agence » passe à vrai", async () => {
    signIn(DIRECTION)
    read.findVisibleById.mockResolvedValue(row())
    write.update.mockResolvedValue(row({ isPublic: true }))
    await LinksServicesImpl.update("link-id", { isPublic: true })
    const [event] = audit.record.mock.calls[0]
    expect(event.data?.changes).toEqual([
      { field: "isPublic", from: false, to: true },
    ])
    expect(event.data?.context).toEqual({ linkScope: "agency" })
  })

  test("reprendre un lien de l'agence en favori : la ligne reste de l'agence (il l'était)", async () => {
    signIn(DIRECTION)
    read.findVisibleById.mockResolvedValue(row({ isPublic: true }))
    write.update.mockResolvedValue(row({ isPublic: false }))
    await LinksServicesImpl.update("link-id", { isPublic: false })
    const [event] = audit.record.mock.calls[0]
    expect(event.data?.changes).toEqual([
      { field: "isPublic", from: true, to: false },
    ])
    expect(event.data?.context).toEqual({ linkScope: "agency" })
  })

  test("aucune ligne quand rien ne change", async () => {
    signIn(EMPLOYEE)
    read.findVisibleById.mockResolvedValue(row())
    write.update.mockResolvedValue(row())
    await LinksServicesImpl.update("link-id", {
      title: "Procédures de l'agence",
    })
    expect(write.update).toHaveBeenCalledTimes(1)
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("suppression d'un favori : l'instantané, portée « personnel » ; d'un lien de l'agence : portée « agence »", async () => {
    signIn(EMPLOYEE)
    read.findVisibleById.mockResolvedValue(row())
    write.delete.mockResolvedValue(true)
    await LinksServicesImpl.delete("link-id")
    expect(audit.record).toHaveBeenLastCalledWith({
      authorId: "employee-id",
      action: "link.deleted",
      targetId: "link-id",
      targetLabel: "Procédures de l'agence",
      searchTerms: [URL_OF_ROW],
      data: {
        snapshot: {
          title: "Procédures de l'agence",
          url: URL_OF_ROW,
          isPublic: false,
        },
        context: { linkScope: "personal" },
      },
    })

    signIn(DIRECTION)
    read.findVisibleById.mockResolvedValue(row({ isPublic: true }))
    await LinksServicesImpl.delete("link-id")
    expect(audit.record.mock.calls[1][0].data?.context).toEqual({
      linkScope: "agency",
    })
  })

  test("suppression multiple : une ligne par lien réellement supprimé, en un lot, chacune avec sa portée, dans l'ordre de la demande", async () => {
    signIn(DIRECTION)
    read.findVisibleByIds.mockResolvedValue([
      row({ id: "pub", isPublic: true, title: "Public" }),
      row({ id: "perso", isPublic: false, title: "Perso" }),
      row({ id: "kept", isPublic: false, title: "Resté" }),
    ])
    // `kept` n'est pas supprimé en base, `ghost` n'est pas visible : ni l'un ni l'autre n'est journalisé.
    write.deleteMany.mockResolvedValue(["perso", "pub"])
    await LinksServicesImpl.deleteMany({
      ids: ["pub", "ghost", "perso", "kept"],
    })

    expect(audit.record).not.toHaveBeenCalled()
    const [events] = vi.mocked(audit.recordMany).mock.calls[0]
    expect(
      events.map((event) => [event.targetId, event.data?.context])
    ).toEqual([
      ["pub", { linkScope: "agency" }],
      ["perso", { linkScope: "personal" }],
    ])
    expect(events.every((event) => event.action === "link.deleted")).toBe(true)
  })

  test("rien n'est écrit quand l'action est refusée", async () => {
    signIn(EMPLOYEE)
    read.findVisibleById.mockResolvedValue(row({ isPublic: true }))
    await expect(
      LinksServicesImpl.update("link-id", { title: "Nouveau" })
    ).rejects.toBeInstanceOf(ForbiddenError)
    await expect(LinksServicesImpl.delete("link-id")).rejects.toBeInstanceOf(
      ForbiddenError
    )
    await expect(
      LinksServicesImpl.create({ title: "X", url: URL_OF_ROW, isPublic: true })
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("une panne de préparation du journal ne fait pas échouer la modification", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    signIn(EMPLOYEE)
    read.findVisibleById.mockResolvedValue(row())
    write.update.mockResolvedValue(row({ title: "Nouveau" }))
    vi.spyOn(audit, "changes").mockImplementation(() => {
      throw new Error("boom")
    })
    await expect(
      LinksServicesImpl.update("link-id", { title: "Nouveau" })
    ).resolves.toMatchObject({ title: "Nouveau" })
    expect(audit.record).not.toHaveBeenCalled()
    expect(error).toHaveBeenCalled()
    error.mockRestore()
  })
})
