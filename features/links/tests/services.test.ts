// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { NotFound } from "@/core/http/http-errors"
import type { BookmarksSqlInfer } from "@/db/schemas"
import type { CurrentUser } from "@/features/accounts/dto/schema"
import { AccountsServicesImpl } from "@/features/accounts/services"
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
  employeeId: string | null = "employee-id",
  kind: "default" | "system" = "default"
): CurrentUser => ({
  id: "user-id",
  name: "Marc Dupont",
  email: "marc.dupont@dynasty8.us",
  employeeId,
  role: {
    id: "role-id",
    name: "Employé",
    level: 2,
    kind,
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
  // Un lien de l'agence, de l'utilisateur (`mine`) ou d'une autre fiche.
  const agencyRow = (id: string, mine = false) =>
    row({
      id,
      isPublic: true,
      employeeId: mine ? "employee-id" : "other-employee-id",
    })
  const AGENCY_REASON =
    "Un lien de l'agence ne se supprime avec la sélection que par son auteur ou un Admin."

  const signInAs = (
    permissions: Permission[],
    kind: "default" | "system" = "default",
    employeeId: string | null = "employee-id"
  ) =>
    accounts.requirePermission.mockResolvedValue(
      userWith(permissions, employeeId, kind)
    )

  test("un employé supprime ses liens personnels, avec sa fiche pour seule portée", async () => {
    signInAs(EMPLOYEE)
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
      ownPublic: false,
      anyPublic: false,
    })
    expect(result).toEqual({ success: ["a", "b"], fail: [] })
  })

  test("la direction supprime ses propres liens de l'agence, pas ceux des autres", async () => {
    signInAs(DIRECTION)
    read.findVisibleByIds.mockResolvedValue([
      agencyRow("mine", true),
      agencyRow("others"),
      personalRow("own"),
    ])
    write.deleteMany.mockResolvedValue(["mine", "own"])

    const result = await LinksServicesImpl.deleteMany({
      ids: ["mine", "others", "own"],
    })

    expect(write.deleteMany).toHaveBeenCalledWith(["mine", "own"], {
      employeeId: "employee-id",
      ownPublic: true,
      anyPublic: false,
    })
    expect(result.success).toEqual(["mine", "own"])
    expect(result.fail).toEqual([{ id: "others", reason: AGENCY_REASON }])
  })

  test("l'auteur d'un lien de l'agence sans link:publish ne le supprime pas ainsi", async () => {
    signInAs(EMPLOYEE)
    read.findVisibleByIds.mockResolvedValue([agencyRow("mine", true)])

    const result = await LinksServicesImpl.deleteMany({ ids: ["mine"] })

    expect(write.deleteMany).not.toHaveBeenCalled()
    expect(result).toEqual({
      success: [],
      fail: [{ id: "mine", reason: AGENCY_REASON }],
    })
  })

  test("un Admin (rôle système) supprime tous les liens de l'agence, les siens ou non", async () => {
    signInAs(DIRECTION, "system")
    read.findVisibleByIds.mockResolvedValue([
      agencyRow("others"),
      agencyRow("mine", true),
      personalRow("own"),
    ])
    write.deleteMany.mockResolvedValue(["others", "mine", "own"])

    const result = await LinksServicesImpl.deleteMany({
      ids: ["others", "mine", "own"],
    })

    expect(write.deleteMany).toHaveBeenCalledWith(["others", "mine", "own"], {
      employeeId: "employee-id",
      ownPublic: true,
      anyPublic: true,
    })
    expect(result).toEqual({ success: ["others", "mine", "own"], fail: [] })
  })

  test("le rôle système sans link:publish n'étend pas sa portée aux liens des autres", async () => {
    signInAs(EMPLOYEE, "system")
    read.findVisibleByIds.mockResolvedValue([agencyRow("others")])

    const result = await LinksServicesImpl.deleteMany({ ids: ["others"] })

    expect(write.deleteMany).not.toHaveBeenCalled()
    expect(result.fail).toEqual([{ id: "others", reason: AGENCY_REASON }])
  })

  test("un Admin sans fiche employé supprime les liens de l'agence, mais n'a aucun lien à lui", async () => {
    signInAs(DIRECTION, "system", null)
    read.findVisibleByIds.mockResolvedValue([agencyRow("others")])
    write.deleteMany.mockResolvedValue(["others"])

    const result = await LinksServicesImpl.deleteMany({ ids: ["others"] })

    expect(read.findVisibleByIds).toHaveBeenCalledWith(["others"], null)
    expect(write.deleteMany).toHaveBeenCalledWith(["others"], {
      employeeId: null,
      ownPublic: true,
      anyPublic: true,
    })
    expect(result.success).toEqual(["others"])
  })

  test("un id inconnu ou invisible (lien d'un autre) est introuvable, sans gêner les autres", async () => {
    signInAs(EMPLOYEE)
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
    signInAs(EMPLOYEE)
    read.findVisibleByIds.mockResolvedValue([personalRow("a")])
    write.deleteMany.mockResolvedValue([])

    const result = await LinksServicesImpl.deleteMany({ ids: ["a"] })

    expect(result).toEqual({
      success: [],
      fail: [{ id: "a", reason: "Lien introuvable." }],
    })
  })

  test("un compte sans fiche employé, sans rôle système, ne supprime rien", async () => {
    signInAs(EMPLOYEE, "default", null)
    read.findVisibleByIds.mockResolvedValue([agencyRow("others")])

    const result = await LinksServicesImpl.deleteMany({ ids: ["a", "others"] })

    expect(write.deleteMany).not.toHaveBeenCalled()
    expect(result.success).toEqual([])
    expect(result.fail).toHaveLength(2)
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
    signInAs(EMPLOYEE)
    await expect(
      LinksServicesImpl.deleteMany({ ids: [] })
    ).rejects.toBeInstanceOf(ValidationError)
  })
})

describe("isMine", () => {
  test("un lien dont la fiche de l'utilisateur est l'auteur est « à moi » ; l'auteur n'est jamais exposé", async () => {
    signIn(DIRECTION)
    read.findPage.mockResolvedValue({
      rows: [
        row({ id: "mine", isPublic: true, employeeId: "employee-id" }),
        row({ id: "others", isPublic: true, employeeId: "other-employee-id" }),
        row({ id: "orphan", isPublic: true, employeeId: null }),
      ],
      total: 3,
    })

    const { items } = await LinksServicesImpl.collections()

    expect(items.map(({ id, isMine }) => [id, isMine])).toEqual([
      ["mine", true],
      ["others", false],
      ["orphan", false],
    ])
    for (const item of items) expect(item).not.toHaveProperty("employeeId")
  })

  test("un compte sans fiche n'a aucun lien à lui", async () => {
    accounts.requirePermission.mockResolvedValue(userWith(DIRECTION, null))
    read.findPage.mockResolvedValue({
      rows: [row({ id: "orphan", isPublic: true, employeeId: null })],
      total: 1,
    })

    const { items } = await LinksServicesImpl.collections()

    expect(items[0].isMine).toBe(false)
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
