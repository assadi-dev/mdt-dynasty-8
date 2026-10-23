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
    findPage: vi.fn(),
    findFramePolicy: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  LinksWriteRepositoriesImpl: {
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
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
