// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { NotFound } from "@/core/http/http-errors"
import type { ClientsSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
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
vi.mock("../repositories/read", () => ({
  ClientsReadRepositoriesImpl: { findById: vi.fn(), findPage: vi.fn() },
}))
vi.mock("../repositories/write", () => ({
  ClientsWriteRepositoriesImpl: {
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const read = vi.mocked(ClientsReadRepositoriesImpl)
const write = vi.mocked(ClientsWriteRepositoriesImpl)

const row: ClientsSqlInfer = {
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

const client = {
  id: "client-id",
  firstName: "Weston",
  lastName: "Dominic",
  phone: "555-0142",
  gender: "male",
  isDead: false,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
}

beforeEach(() => {
  vi.resetAllMocks()
  accounts.requirePermission.mockResolvedValue({} as never)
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
    read.findPage.mockResolvedValue({ rows: [row], total: 1 })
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
    read.findPage.mockResolvedValue({ rows: [row], total: 41 })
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
    read.findPage.mockResolvedValue({ rows: [], total: 0 })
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
  test("crée le client et le renvoie", async () => {
    write.create.mockResolvedValue(row)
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
    expect(created).toEqual(client)
  })

  test("un téléphone vide ou absent s'écrit null en base", async () => {
    write.create.mockResolvedValue({ ...row, phone: null })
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
    write.update.mockResolvedValue({ ...row, isDead: true })
    const updated = await ClientsServicesImpl.update("client-id", {
      isDead: true,
    })
    expect(write.update).toHaveBeenCalledWith("client-id", { isDead: true })
    expect(updated.isDead).toBe(true)
  })

  test("un téléphone vide efface le numéro (null)", async () => {
    write.update.mockResolvedValue({ ...row, phone: null })
    await ClientsServicesImpl.update("client-id", { phone: "" })
    expect(write.update).toHaveBeenCalledWith("client-id", { phone: null })
  })

  test("NotFound si le client n'existe pas ou est supprimé", async () => {
    write.update.mockResolvedValue(null)
    await expect(
      ClientsServicesImpl.update("nope", { isDead: true })
    ).rejects.toBeInstanceOf(NotFound)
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
    write.delete.mockResolvedValue(true)
    await expect(
      ClientsServicesImpl.delete("client-id")
    ).resolves.toBeUndefined()
    expect(write.delete).toHaveBeenCalledWith("client-id")
  })

  test("NotFound si le client n'existe pas ou est déjà supprimé", async () => {
    write.delete.mockResolvedValue(false)
    await expect(ClientsServicesImpl.delete("nope")).rejects.toBeInstanceOf(
      NotFound
    )
  })

  test("ValidationError sur un identifiant vide : aucune écriture", async () => {
    await expect(ClientsServicesImpl.delete("")).rejects.toBeInstanceOf(
      ValidationError
    )
    expect(write.delete).not.toHaveBeenCalled()
  })
})

describe("deleteMany", () => {
  test("supprime les clients et renvoie le nombre réellement supprimé", async () => {
    write.deleteMany.mockResolvedValue(2)
    expect(
      await ClientsServicesImpl.deleteMany({ ids: ["a", "b", "inconnu"] })
    ).toEqual({ deletedCount: 2 })
    expect(write.deleteMany).toHaveBeenCalledWith(["a", "b", "inconnu"])
  })

  test("un identifiant en double n'est transmis qu'une fois", async () => {
    write.deleteMany.mockResolvedValue(1)
    await ClientsServicesImpl.deleteMany({ ids: ["a", "a"] })
    expect(write.deleteMany).toHaveBeenCalledWith(["a"])
  })

  test("aucun client trouvé : 0, sans erreur (suppression idempotente)", async () => {
    write.deleteMany.mockResolvedValue(0)
    expect(await ClientsServicesImpl.deleteMany({ ids: ["a"] })).toEqual({
      deletedCount: 0,
    })
  })

  test("ValidationError sur une sélection vide : aucune écriture", async () => {
    await expect(
      ClientsServicesImpl.deleteMany({ ids: [] })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.deleteMany).not.toHaveBeenCalled()
  })
})
