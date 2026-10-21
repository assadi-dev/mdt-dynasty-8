// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { DEFAULT_ROLES } from "@/core/roles"
import type { RolesSqlInfer } from "@/db/schemas"

import { ALL_PERMISSIONS } from "../entities/permissions"
import { RolesReadRepositoriesImpl } from "../repositories/read"
import { RolesWriteRepositoriesImpl } from "../repositories/write"
import { RolesServicesImpl } from "../services"

vi.mock("../repositories/read", () => ({
  RolesReadRepositoriesImpl: {
    findById: vi.fn(),
    findByKind: vi.fn(),
    findByKindAndName: vi.fn(),
    findAll: vi.fn(),
    findPermissions: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  RolesWriteRepositoriesImpl: { create: vi.fn() },
}))

const read = vi.mocked(RolesReadRepositoriesImpl)
const write = vi.mocked(RolesWriteRepositoriesImpl)

function roleRow(overrides: Partial<RolesSqlInfer> = {}): RolesSqlInfer {
  return {
    id: "role-id",
    name: "Manager",
    rank: 3,
    kind: "custom",
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    ...overrides,
  }
}

beforeEach(() => vi.resetAllMocks())

describe("withImpliedRead", () => {
  test("ajoute :read de chaque ressource, sans doublon", () => {
    expect(
      RolesServicesImpl.withImpliedRead([
        "account:block",
        "account:create",
        "role:update",
      ])
    ).toEqual([
      "account:read",
      "account:create",
      "account:block",
      "role:read",
      "role:update",
    ])
  })
})

describe("canManage", () => {
  const admin = { kind: "system", rank: 1 } as const
  const patron = { kind: "default", rank: 2 } as const
  const manager = { kind: "custom", rank: 3 } as const

  test("l'Admin gère tout sauf le rôle système", () => {
    expect(RolesServicesImpl.canManage(admin, patron)).toBe(true)
    expect(RolesServicesImpl.canManage(admin, manager)).toBe(true)
    expect(RolesServicesImpl.canManage(admin, admin)).toBe(false)
  })

  test("un rôle custom ne gère que les rangs strictement inférieurs", () => {
    expect(
      RolesServicesImpl.canManage(manager, { kind: "custom", rank: 4 })
    ).toBe(true)
    expect(
      RolesServicesImpl.canManage(manager, { kind: "custom", rank: 3 })
    ).toBe(false)
    expect(
      RolesServicesImpl.canManage(manager, { kind: "custom", rank: 2 })
    ).toBe(false)
  })

  test("le Patron n'est modifiable que par l'Admin", () => {
    expect(RolesServicesImpl.canManage(patron, patron)).toBe(false)
    expect(RolesServicesImpl.canManage(manager, patron)).toBe(false)
  })
})

describe("canGrant", () => {
  test("on ne donne que les droits qu'on possède", () => {
    const actor = {
      kind: "custom",
      rank: 3,
      permissions: ["account:read", "account:block"],
    } as const
    expect(RolesServicesImpl.canGrant(actor, ["account:block"])).toBe(true)
    expect(RolesServicesImpl.canGrant(actor, ["account:delete"])).toBe(false)
  })

  test("role:delete reste réservé au rôle système", () => {
    const patron = {
      kind: "default",
      rank: 2,
      permissions: ["role:read", "role:delete"],
    } as const
    expect(RolesServicesImpl.canGrant(patron, ["role:delete"])).toBe(false)
    expect(
      RolesServicesImpl.canGrant({ kind: "system", rank: 1, permissions: [] }, [
        "role:delete",
      ])
    ).toBe(true)
  })
})

describe("getById", () => {
  test("le rôle système reçoit tout le catalogue", async () => {
    read.findById.mockResolvedValue(roleRow({ kind: "system", rank: 1 }))
    const role = await RolesServicesImpl.getById("role-id")
    expect(role?.permissions).toEqual(ALL_PERMISSIONS)
    expect(read.findPermissions).not.toHaveBeenCalled()
  })

  test("ignore les clés stockées absentes du catalogue", async () => {
    read.findById.mockResolvedValue(roleRow())
    read.findPermissions.mockResolvedValue(["account:read", "fourriere:vider"])
    const role = await RolesServicesImpl.getById("role-id")
    expect(role?.permissions).toEqual(["account:read"])
  })

  test("renvoie null si le rôle n'existe pas", async () => {
    read.findById.mockResolvedValue(null)
    expect(await RolesServicesImpl.getById("absent")).toBeNull()
  })
})

describe("list", () => {
  test("rend les rôles dans l'ordre du repository, avec leurs permissions", async () => {
    read.findAll.mockResolvedValue([
      roleRow({ id: "admin", name: "Admin", rank: 1, kind: "system" }),
      roleRow({ id: "agent", name: "Agent", rank: 4 }),
    ])
    read.findPermissions.mockResolvedValue(["client:read"])
    expect(await RolesServicesImpl.list()).toEqual([
      {
        id: "admin",
        name: "Admin",
        rank: 1,
        kind: "system",
        permissions: [...ALL_PERMISSIONS],
      },
      {
        id: "agent",
        name: "Agent",
        rank: 4,
        kind: "custom",
        permissions: ["client:read"],
      },
    ])
    // Le rôle système reçoit tout le catalogue sans lecture en base.
    expect(read.findPermissions).toHaveBeenCalledTimes(1)
  })
})

describe("seedDefaults", () => {
  test("crée Admin, Patron et Employé, sans role:delete pour le Patron", async () => {
    read.findByKind.mockResolvedValue(null)
    read.findByKindAndName.mockResolvedValue(null)
    write.create.mockImplementation(async (data) =>
      roleRow({ ...data, id: data.name })
    )
    read.findPermissions.mockResolvedValue([])

    await RolesServicesImpl.seedDefaults()

    expect(write.create).toHaveBeenCalledTimes(3)
    const [adminCall, patronCall, employeeCall] = write.create.mock.calls
    // Dans l'ordre des rangs, chacun avec la définition de `core/roles.ts`.
    expect(adminCall[0]).toMatchObject(DEFAULT_ROLES.admin)
    expect(adminCall[1]).toEqual([])
    expect(patronCall[0]).toMatchObject(DEFAULT_ROLES.patron)
    expect(patronCall[1]).not.toContain("role:delete")
    expect(patronCall[1]).toContain("account:create")
    expect(employeeCall[0]).toMatchObject(DEFAULT_ROLES.employee)
    expect(employeeCall[1]).toEqual([
      "dashboard:read",
      "client:read",
      "property:read",
    ])
  })

  test("ne recrée pas un rôle existant", async () => {
    read.findByKind.mockResolvedValue(roleRow({ kind: "system", rank: 1 }))
    read.findByKindAndName.mockImplementation(async (kind, name) =>
      roleRow({ kind, name, rank: name === "Patron" ? 2 : 3 })
    )
    read.findPermissions.mockResolvedValue([])
    await RolesServicesImpl.seedDefaults()
    expect(write.create).not.toHaveBeenCalled()
  })

  test("crée l'Employé quand seul le Patron existe (les deux sont `default`)", async () => {
    read.findByKind.mockResolvedValue(roleRow({ kind: "system", rank: 1 }))
    read.findByKindAndName.mockImplementation(async (kind, name) =>
      name === "Patron" ? roleRow({ kind, name, rank: 2 }) : null
    )
    write.create.mockImplementation(async (data) =>
      roleRow({ ...data, id: data.name })
    )
    read.findPermissions.mockResolvedValue([])

    const { employee } = await RolesServicesImpl.seedDefaults()

    expect(write.create).toHaveBeenCalledTimes(1)
    expect(employee).toMatchObject({ name: "Employé", kind: "default" })
  })
})
