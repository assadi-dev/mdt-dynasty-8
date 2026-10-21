// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import {
  BadRequest,
  Conflict,
  Forbidden,
  NotFound,
} from "@/core/http/http-errors"
import type { EmployeesSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { MediasServicesImpl } from "@/features/medias/services"
import type { Role } from "@/features/roles/dto/schema"
import {
  ALL_PERMISSIONS,
  SYSTEM_ONLY_PERMISSIONS,
} from "@/features/roles/entities/permissions"
import { RolesServicesImpl } from "@/features/roles/services"
import { ForbiddenError, ValidationError } from "@/lib/errors"

import type { EmployeeRow } from "../entities/repository"
import { EmployeesReadRepositoriesImpl } from "../repositories/read"
import { EmployeesWriteRepositoriesImpl } from "../repositories/write"
import { EmployeesServicesImpl } from "../services"

// Better Auth : le service appelle `auth.$context` lui-même (pas de repository), on en simule
// l'adapter interne.
const ctx = vi.hoisted(() => ({
  password: { hash: vi.fn() },
  internalAdapter: {
    createUser: vi.fn(),
    linkAccount: vi.fn(),
    deleteUser: vi.fn(),
    updateUser: vi.fn(),
    updatePassword: vi.fn(),
    findCredentialAccount: vi.fn(),
    deleteUserSessions: vi.fn(),
  },
}))
vi.mock("@/lib/auth", () => ({ auth: { $context: Promise.resolve(ctx) } }))

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: {
    requirePermission: vi.fn(),
    requireUser: vi.fn(),
    syncMyAccountName: vi.fn(),
  },
}))
vi.mock("@/features/medias/services", () => ({
  MediasServicesImpl: { getById: vi.fn(), deleteWithFileByKey: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  EmployeesReadRepositoriesImpl: {
    findByUserId: vi.fn(),
    findSectors: vi.fn(),
    findById: vi.fn(),
    findPage: vi.fn(),
    findSectorsByEmployeeIds: vi.fn(),
    countAccountsByRoleId: vi.fn(),
    existsAccountByEmail: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  EmployeesWriteRepositoriesImpl: {
    updateProfile: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setPhoto: vi.fn(),
    archive: vi.fn(),
  },
}))
// Les repositories des rôles touchent `@/db` : on les isole ; les règles de rang
// (`canManage`, `canGrant`, `hasPermission`) restent les vraies.
vi.mock("@/features/roles/repositories/read", () => ({
  RolesReadRepositoriesImpl: {},
}))
vi.mock("@/features/roles/repositories/write", () => ({
  RolesWriteRepositoriesImpl: {},
}))
vi.mock("@/features/roles/services", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("@/features/roles/services")>()
  return {
    RolesServicesImpl: {
      ...original.RolesServicesImpl,
      getById: vi.fn(),
      list: vi.fn(),
      seedDefaults: vi.fn(),
    },
  }
})

const accounts = vi.mocked(AccountsServicesImpl)
const medias = vi.mocked(MediasServicesImpl)
const roles = vi.mocked(RolesServicesImpl)
const read = vi.mocked(EmployeesReadRepositoriesImpl)
const write = vi.mocked(EmployeesWriteRepositoriesImpl)
const adapter = ctx.internalAdapter

const EMPLOYEE_PERMISSIONS = [
  "employee:read",
  "employee:create",
  "employee:update",
  "employee:update-photo",
  "employee:delete",
  "account:read",
  "account:create",
  "account:delete",
  "account:assign-role",
  "account:reset-password",
] as const

const admin: Role = {
  id: "admin",
  name: "Admin",
  level: 1,
  kind: "system",
  permissions: [...ALL_PERMISSIONS],
}
const patron: Role = {
  id: "patron",
  name: "Patron",
  level: 2,
  kind: "default",
  permissions: ALL_PERMISSIONS.filter(
    (permission) => !SYSTEM_ONLY_PERMISSIONS.includes(permission)
  ),
}
const manager: Role = {
  id: "manager",
  name: "Manager",
  level: 3,
  kind: "custom",
  permissions: [...EMPLOYEE_PERMISSIONS],
}
const agent: Role = {
  id: "agent",
  name: "Agent immobilier",
  level: 5,
  kind: "custom",
  permissions: [],
}
// Un grade de rang inférieur à Manager mais avec un droit que Manager n'a pas.
const powerful: Role = {
  id: "powerful",
  name: "Comptable",
  level: 4,
  kind: "custom",
  permissions: ["property:delete"],
}
// Rôle par défaut (seedé comme le Patron), en bas de la hiérarchie.
const employe: Role = {
  id: "employe",
  name: "Employé",
  level: 6,
  kind: "default",
  permissions: ["dashboard:read", "client:read", "property:read"],
}
const roleById: Record<string, Role> = {
  admin,
  patron,
  manager,
  agent,
  powerful,
  employe,
}

function actAs(role: Role | null, id = "actor-id") {
  accounts.requirePermission.mockResolvedValue({
    id,
    name: "Acteur Test",
    email: "acteur@dynasty8.us",
    role,
  })
}

const employee: EmployeesSqlInfer = {
  id: "employee-id",
  userId: "user-1",
  firstName: "Dominic",
  lastName: "Weston",
  gender: "male",
  birthDate: "1994-04-12",
  phone: "555-1728",
  iban: "068NOF",
  photoId: null,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
  deletedAt: null,
}

function accountOf(
  role: Role | null,
  id = "user-1",
  ban: { banned: boolean; banExpires: Date | null } = {
    banned: false,
    banExpires: null,
  }
) {
  return {
    id,
    email: "dominic.weston@dynasty8.us",
    ...ban,
    role: role && {
      id: role.id,
      name: role.name,
      level: role.level,
      kind: role.kind,
    },
  }
}

function rowOf(
  role: Role | null = agent,
  overrides: Partial<EmployeesSqlInfer> = {}
): EmployeeRow {
  return { employee: { ...employee, ...overrides }, account: accountOf(role) }
}

const validCreate = {
  firstName: "Marc",
  lastName: "Dupont",
  gender: "male" as const,
  phone: "555-0100",
  roleId: "agent",
}

beforeEach(() => {
  vi.resetAllMocks()
  actAs(manager)
  roles.getById.mockImplementation(async (id) => roleById[id] ?? null)
  read.findById.mockResolvedValue(rowOf())
  read.findSectors.mockResolvedValue(["San Andreas"])
  read.existsAccountByEmail.mockResolvedValue(false)
  read.countAccountsByRoleId.mockResolvedValue(2)
  write.create.mockResolvedValue({ ...employee, id: "new-employee-id" })
  ctx.password.hash.mockImplementation(async (password: string) => {
    return `hash:${password}`
  })
  adapter.createUser.mockResolvedValue({ id: "new-user-id" })
  adapter.findCredentialAccount.mockResolvedValue({ id: "credential" })
})

describe("statut du compte (suspended)", () => {
  const DAY = 24 * 60 * 60 * 1000

  test.each([
    ["non bloqué", { banned: false, banExpires: null }, false],
    ["bloqué sans fin", { banned: true, banExpires: null }, true],
    [
      "bloqué jusqu'à demain",
      { banned: true, banExpires: new Date(Date.now() + DAY) },
      true,
    ],
    [
      "blocage échu hier",
      { banned: true, banExpires: new Date(Date.now() - DAY) },
      false,
    ],
  ])("%s → suspended = %s", async (_, ban, expected) => {
    read.findById.mockResolvedValue({
      employee,
      account: accountOf(agent, "user-1", ban),
    })
    const result = await EmployeesServicesImpl.getById("employee-id")
    expect(result.account?.suspended).toBe(expected)
    // Le détail du blocage (`banned`, `banExpires`) ne sort pas du service.
    expect(result.account).not.toHaveProperty("banned")
    expect(result.account).not.toHaveProperty("banExpires")
  })
})

describe("grades", () => {
  const assignableIds = async () =>
    (await EmployeesServicesImpl.grades())
      .filter((grade) => grade.assignable)
      .map((grade) => grade.id)

  beforeEach(() => {
    vi.mocked(RolesServicesImpl.list).mockResolvedValue([
      admin,
      patron,
      manager,
      powerful,
      agent,
    ])
  })

  test("exige employee:read, puis rend tous les grades, sans leurs permissions", async () => {
    actAs(manager)
    const grades = await EmployeesServicesImpl.grades()
    expect(accounts.requirePermission).toHaveBeenCalledWith("employee:read")
    expect(grades.map((grade) => grade.id)).toEqual([
      "admin",
      "patron",
      "manager",
      "powerful",
      "agent",
    ])
    expect(grades[0]).toEqual({
      id: "admin",
      name: "Admin",
      level: 1,
      kind: "system",
      assignable: false,
    })
  })

  test("`assignable` : rang inférieur et droits possédés (Manager)", async () => {
    actAs(manager)
    // Pas Admin, Patron, ni son propre rang ; pas Comptable, qui a un droit que Manager n'a pas.
    expect(await assignableIds()).toEqual(["agent"])
  })

  test("`assignable` : l'Admin donne tous les grades", async () => {
    actAs(admin)
    expect(await assignableIds()).toEqual([
      "admin",
      "patron",
      "manager",
      "powerful",
      "agent",
    ])
  })

  test("`assignable` : le Patron donne les grades de rang inférieur, Employé (rôle par défaut) compris", async () => {
    vi.mocked(RolesServicesImpl.list).mockResolvedValue([
      admin,
      patron,
      manager,
      agent,
      employe,
    ])
    actAs(patron)
    expect(await assignableIds()).toEqual(["manager", "agent", "employe"])
  })

  test("`assignable` : sans rôle, aucun grade", async () => {
    actAs(null)
    expect(await assignableIds()).toEqual([])
  })

  test("sans employee:read : Forbidden, sans lire les rôles", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("employee:read")
    )
    await expect(EmployeesServicesImpl.grades()).rejects.toThrow(ForbiddenError)
    expect(RolesServicesImpl.list).not.toHaveBeenCalled()
  })
})

describe("getById et collections", () => {
  test("exigent employee:read avant toute lecture", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("employee:read")
    )
    await expect(EmployeesServicesImpl.getById("employee-id")).rejects.toThrow(
      ForbiddenError
    )
    await expect(EmployeesServicesImpl.collections()).rejects.toThrow(
      ForbiddenError
    )
    expect(accounts.requirePermission).toHaveBeenCalledWith("employee:read")
    expect(read.findById).not.toHaveBeenCalled()
    expect(read.findPage).not.toHaveBeenCalled()
  })

  test("getById : NotFound si la fiche n'existe pas", async () => {
    read.findById.mockResolvedValue(null)
    await expect(
      EmployeesServicesImpl.getById("employee-id")
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("getById : renvoie la fiche avec son compte, son grade et ses secteurs, sans null", async () => {
    expect(await EmployeesServicesImpl.getById("employee-id")).toEqual({
      id: "employee-id",
      firstName: "Dominic",
      lastName: "Weston",
      gender: "male",
      birthDate: "1994-04-12",
      phone: "555-1728",
      iban: "068NOF",
      sectors: ["San Andreas"],
      photoId: null,
      account: {
        id: "user-1",
        email: "dominic.weston@dynasty8.us",
        suspended: false,
        role: {
          id: "agent",
          name: "Agent immobilier",
          level: 5,
          kind: "custom",
        },
      },
      createdAt: employee.createdAt,
      updatedAt: employee.updatedAt,
    })

    read.findById.mockResolvedValue(
      rowOf(agent, { birthDate: null, phone: null, iban: null })
    )
    expect(await EmployeesServicesImpl.getById("employee-id")).toMatchObject({
      birthDate: "",
      phone: "",
      iban: "",
    })
  })

  test("collections : ValidationError pour une requête invalide, rien n'est lu", async () => {
    await expect(
      EmployeesServicesImpl.collections({ orderBy: "password" as never })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findPage).not.toHaveBeenCalled()
  })

  test("collections : passe la requête validée au repository et pagine le résultat", async () => {
    read.findPage.mockResolvedValue({
      rows: [
        rowOf(agent),
        {
          employee: { ...employee, id: "other-id", userId: null },
          account: null,
        },
      ],
      total: 41,
      totalPage: 3,
    })
    read.findSectorsByEmployeeIds.mockResolvedValue({
      "employee-id": ["San Andreas", "Blaine County"],
    })

    const page = await EmployeesServicesImpl.collections({
      page: "2",
      pageSize: "20",
      status: "suspended",
    })

    expect(read.findPage).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 2,
        pageSize: 20,
        status: "suspended",
        orderBy: "createdAt",
      })
    )
    expect(read.findSectorsByEmployeeIds).toHaveBeenCalledWith([
      "employee-id",
      "other-id",
    ])
    expect(page).toMatchObject({
      total: 41,
      page: 2,
      pageSize: 20,
      pageCount: 3,
    })
    expect(page.items.map((item) => item.sectors)).toEqual([
      ["San Andreas", "Blaine County"],
      [],
    ])
    expect(page.items[1].account).toBeNull()
  })
})

describe("create", () => {
  test("exige employee:create ET account:create : sans la seconde, rien n'est créé", async () => {
    actAs({ ...manager, permissions: ["employee:create"] })
    await expect(
      EmployeesServicesImpl.create(validCreate)
    ).rejects.toMatchObject({ permission: "account:create" })
    expect(adapter.createUser).not.toHaveBeenCalled()
    expect(write.create).not.toHaveBeenCalled()
  })

  test("sans la première permission, l'acteur est refusé avant toute lecture", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("employee:create")
    )
    await expect(EmployeesServicesImpl.create(validCreate)).rejects.toThrow(
      ForbiddenError
    )
    expect(accounts.requirePermission).toHaveBeenCalledWith("employee:create")
    expect(roles.getById).not.toHaveBeenCalled()
  })

  test("ValidationError pour une entrée invalide : rien n'est créé", async () => {
    await expect(
      EmployeesServicesImpl.create({ ...validCreate, phone: "" })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(adapter.createUser).not.toHaveBeenCalled()
  })

  test("NotFound si le grade n'existe pas", async () => {
    await expect(
      EmployeesServicesImpl.create({ ...validCreate, roleId: "inconnu" })
    ).rejects.toBeInstanceOf(NotFound)
    expect(adapter.createUser).not.toHaveBeenCalled()
  })

  test.each([
    ["un grade de même rang", manager, "manager"],
    ["un grade plus haut (Patron)", manager, "patron"],
    [
      "un grade de rang inférieur mais avec un droit qu'on n'a pas",
      manager,
      "powerful",
    ],
    ["le grade Admin", manager, "admin"],
    ["le grade Patron, pour un Patron", patron, "patron"],
  ])("Forbidden pour %s", async (_, actor, roleId) => {
    actAs(actor)
    await expect(
      EmployeesServicesImpl.create({ ...validCreate, roleId })
    ).rejects.toBeInstanceOf(Forbidden)
    expect(adapter.createUser).not.toHaveBeenCalled()
    expect(write.create).not.toHaveBeenCalled()
  })

  test("un Patron recrute un Employé (rôle par défaut de rang inférieur)", async () => {
    actAs(patron)
    await EmployeesServicesImpl.create({ ...validCreate, roleId: "employe" })
    expect(adapter.createUser).toHaveBeenCalledTimes(1)
  })

  test("un Admin peut attribuer n'importe quel grade, Admin compris", async () => {
    actAs(admin)
    for (const roleId of ["admin", "patron", "agent"]) {
      await EmployeesServicesImpl.create({ ...validCreate, roleId })
    }
    expect(adapter.createUser).toHaveBeenCalledTimes(3)
  })

  test("Conflict si l'email est déjà pris : rien n'est créé", async () => {
    read.existsAccountByEmail.mockResolvedValue(true)
    await expect(
      EmployeesServicesImpl.create(validCreate)
    ).rejects.toBeInstanceOf(Conflict)
    expect(read.existsAccountByEmail).toHaveBeenCalledWith(
      "marc.dupont@dynasty8.us"
    )
    expect(adapter.createUser).not.toHaveBeenCalled()
  })

  test("crée le compte par Better Auth (service, pas repository) : utilisateur nommé « prénom nom », mot de passe haché, compte credential lié", async () => {
    await EmployeesServicesImpl.create({
      ...validCreate,
      password: "motdepasse1",
    })

    expect(ctx.password.hash).toHaveBeenCalledWith("motdepasse1")
    expect(adapter.createUser).toHaveBeenCalledWith(
      {
        name: "Marc Dupont",
        email: "marc.dupont@dynasty8.us",
        roleId: "agent",
        emailVerified: true,
      },
      { method: "admin" }
    )
    expect(adapter.linkAccount).toHaveBeenCalledWith({
      userId: "new-user-id",
      providerId: "credential",
      accountId: "new-user-id",
      password: "hash:motdepasse1",
    })
  })

  test("l'email est `identifiant@domaine` : l'identifiant se déduit du nom (sans accent, en minuscules) ; un identifiant donné prime", async () => {
    await EmployeesServicesImpl.create({
      ...validCreate,
      firstName: "Élodie-Anne",
      lastName: "De La Cruz",
    })
    expect(adapter.createUser).toHaveBeenLastCalledWith(
      expect.objectContaining({ email: "elodie-anne.de-la-cruz@dynasty8.us" }),
      expect.anything()
    )

    await EmployeesServicesImpl.create({
      ...validCreate,
      login: "  M.Dupont ",
    })
    expect(adapter.createUser).toHaveBeenLastCalledWith(
      expect.objectContaining({ email: "m.dupont@dynasty8.us" }),
      expect.anything()
    )
  })

  test("BadRequest quand le nom ne donne aucun identifiant", async () => {
    await expect(
      EmployeesServicesImpl.create({
        ...validCreate,
        firstName: "李",
        lastName: "王",
      })
    ).rejects.toBeInstanceOf(BadRequest)
    expect(adapter.createUser).not.toHaveBeenCalled()
  })

  test("écrit la fiche après le compte, avec l'identifiant de celui-ci", async () => {
    await EmployeesServicesImpl.create({
      ...validCreate,
      iban: "DUPONT",
      sectors: ["San Andreas", "San Andreas", "Blaine County"],
    })

    expect(write.create).toHaveBeenCalledWith(
      {
        userId: "new-user-id",
        firstName: "Marc",
        lastName: "Dupont",
        gender: "male",
        birthDate: null,
        phone: "555-0100",
        iban: "DUPONT",
      },
      ["San Andreas", "Blaine County"]
    )
    expect(adapter.linkAccount.mock.invocationCallOrder[0]).toBeLessThan(
      write.create.mock.invocationCallOrder[0]
    )
  })

  test("un IBAN ou une date vides s'écrivent null", async () => {
    await EmployeesServicesImpl.create({
      ...validCreate,
      iban: "",
      birthDate: "",
    })
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({ iban: null, birthDate: null }),
      []
    )
  })

  test("sans mot de passe fourni, en génère un (20 caractères alphanumériques) et le rend une fois", async () => {
    const result = await EmployeesServicesImpl.create(validCreate)

    expect(result.temporaryPassword).toMatch(/^[A-Za-z0-9]{20}$/)
    expect(ctx.password.hash).toHaveBeenCalledWith(result.temporaryPassword)
  })

  test("avec un mot de passe fourni, ne rend rien (null)", async () => {
    const result = await EmployeesServicesImpl.create({
      ...validCreate,
      password: "motdepasse1",
    })
    expect(result.temporaryPassword).toBeNull()
  })

  test("rend la fiche créée, relue", async () => {
    const result = await EmployeesServicesImpl.create(validCreate)
    expect(read.findById).toHaveBeenCalledWith("new-employee-id")
    expect(result.employee.id).toBe("employee-id")
  })

  test("si la fiche échoue, le compte est supprimé et l'erreur remonte", async () => {
    write.create.mockRejectedValue(new Error("base injoignable"))
    await expect(EmployeesServicesImpl.create(validCreate)).rejects.toThrow(
      "base injoignable"
    )
    expect(adapter.deleteUser).toHaveBeenCalledWith("new-user-id")
  })

  test("si le compte credential échoue, l'utilisateur est supprimé et aucune fiche n'est écrite", async () => {
    adapter.linkAccount.mockRejectedValue(new Error("base injoignable"))
    await expect(EmployeesServicesImpl.create(validCreate)).rejects.toThrow(
      "base injoignable"
    )
    expect(adapter.deleteUser).toHaveBeenCalledWith("new-user-id")
    expect(write.create).not.toHaveBeenCalled()
  })
})

describe("update", () => {
  test("sans permission : rien n'est lu ni écrit", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("employee:update")
    )
    await expect(
      EmployeesServicesImpl.update("employee-id", { phone: "555-0000" })
    ).rejects.toThrow(ForbiddenError)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("ValidationError : modification vide ou champ invalide", async () => {
    await expect(
      EmployeesServicesImpl.update("employee-id", {})
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      EmployeesServicesImpl.update("employee-id", { phone: "abc" })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("NotFound si la fiche n'existe pas", async () => {
    read.findById.mockResolvedValue(null)
    await expect(
      EmployeesServicesImpl.update("employee-id", { phone: "555-0000" })
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("Forbidden pour un employé de rang supérieur ou égal ; autorisé pour un rang inférieur", async () => {
    read.findById.mockResolvedValue(rowOf(manager))
    await expect(
      EmployeesServicesImpl.update("employee-id", { phone: "555-0000" })
    ).rejects.toBeInstanceOf(Forbidden)
    read.findById.mockResolvedValue(rowOf(patron))
    await expect(
      EmployeesServicesImpl.update("employee-id", { phone: "555-0000" })
    ).rejects.toBeInstanceOf(Forbidden)
    expect(write.update).not.toHaveBeenCalled()

    read.findById.mockResolvedValue(rowOf(agent))
    await EmployeesServicesImpl.update("employee-id", { phone: "555-0000" })
    expect(write.update).toHaveBeenCalledTimes(1)
  })

  test("on peut modifier sa propre fiche, même à rang égal", async () => {
    actAs(manager, "user-1")
    read.findById.mockResolvedValue(rowOf(manager))
    await EmployeesServicesImpl.update("employee-id", { phone: "555-0000" })
    expect(write.update).toHaveBeenCalledTimes(1)
  })

  test("un employé sans compte n'a pas de rang : la permission suffit", async () => {
    read.findById.mockResolvedValue({ employee, account: null })
    await EmployeesServicesImpl.update("employee-id", { phone: "555-0000" })
    expect(write.update).toHaveBeenCalledTimes(1)
    expect(adapter.updateUser).not.toHaveBeenCalled()
  })

  test("n'écrit que les champs envoyés ; vider l'IBAN ou la date l'efface (null)", async () => {
    await EmployeesServicesImpl.update("employee-id", { phone: "555-0000" })
    expect(write.update).toHaveBeenLastCalledWith(
      "employee-id",
      { phone: "555-0000" },
      undefined
    )

    await EmployeesServicesImpl.update("employee-id", {
      iban: "",
      birthDate: "",
    })
    expect(write.update).toHaveBeenLastCalledWith(
      "employee-id",
      { iban: null, birthDate: null },
      undefined
    )
  })

  test("les secteurs envoyés remplacent les anciens, doublons retirés", async () => {
    await EmployeesServicesImpl.update("employee-id", {
      sectors: ["Blaine County", "Blaine County"],
    })
    expect(write.update).toHaveBeenCalledWith("employee-id", {}, [
      "Blaine County",
    ])
  })

  test("le nom du compte suit la fiche : « prénom nom », l'autre moitié reprise de la fiche", async () => {
    await EmployeesServicesImpl.update("employee-id", { lastName: "Smith" })
    expect(adapter.updateUser).toHaveBeenCalledWith("user-1", {
      name: "Dominic Smith",
    })
    expect(write.update.mock.invocationCallOrder[0]).toBeLessThan(
      adapter.updateUser.mock.invocationCallOrder[0]
    )
  })

  test("le compte n'est pas touché quand le nom ne change pas", async () => {
    await EmployeesServicesImpl.update("employee-id", { phone: "555-0000" })
    expect(adapter.updateUser).not.toHaveBeenCalled()
  })
})

describe("delete", () => {
  test("exige employee:delete ET account:delete : sans la seconde, rien n'est supprimé", async () => {
    actAs({ ...manager, permissions: ["employee:delete"] })
    await expect(
      EmployeesServicesImpl.delete("employee-id")
    ).rejects.toMatchObject({ permission: "account:delete" })
    expect(adapter.deleteUser).not.toHaveBeenCalled()
    expect(write.archive).not.toHaveBeenCalled()
  })

  test("NotFound si la fiche n'existe pas", async () => {
    read.findById.mockResolvedValue(null)
    await expect(
      EmployeesServicesImpl.delete("employee-id")
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("Conflict pour sa propre fiche : elle se supprime depuis « Mon profil »", async () => {
    actAs(manager, "user-1")
    read.findById.mockResolvedValue(rowOf(manager))
    await expect(
      EmployeesServicesImpl.delete("employee-id")
    ).rejects.toBeInstanceOf(Conflict)
    expect(adapter.deleteUser).not.toHaveBeenCalled()
  })

  test("Forbidden pour un employé de rang supérieur ou égal", async () => {
    read.findById.mockResolvedValue(rowOf(manager))
    await expect(
      EmployeesServicesImpl.delete("employee-id")
    ).rejects.toBeInstanceOf(Forbidden)
    expect(adapter.deleteUser).not.toHaveBeenCalled()
    expect(write.archive).not.toHaveBeenCalled()
  })

  test("supprime le compte par Better Auth, puis archive la fiche", async () => {
    await EmployeesServicesImpl.delete("employee-id")

    expect(adapter.deleteUser).toHaveBeenCalledWith("user-1")
    expect(write.archive).toHaveBeenCalledWith("employee-id")
    expect(adapter.deleteUser.mock.invocationCallOrder[0]).toBeLessThan(
      write.archive.mock.invocationCallOrder[0]
    )
  })

  test("le dernier Admin ne se supprime pas : rien n'est supprimé", async () => {
    actAs(admin)
    read.findById.mockResolvedValue(rowOf(admin))
    read.countAccountsByRoleId.mockResolvedValue(1)
    await expect(
      EmployeesServicesImpl.delete("employee-id")
    ).rejects.toBeInstanceOf(Conflict)
    expect(read.countAccountsByRoleId).toHaveBeenCalledWith("admin")
    expect(adapter.deleteUser).not.toHaveBeenCalled()
    expect(write.archive).not.toHaveBeenCalled()
  })

  test("un Admin peut supprimer un autre Admin quand il y en a plusieurs", async () => {
    actAs(admin)
    read.findById.mockResolvedValue(rowOf(admin))
    read.countAccountsByRoleId.mockResolvedValue(2)
    await EmployeesServicesImpl.delete("employee-id")
    expect(adapter.deleteUser).toHaveBeenCalledWith("user-1")
  })

  test("si la fiche échoue après le compte, l'erreur remonte ; rejouer termine (la fiche n'a plus de compte)", async () => {
    write.archive.mockRejectedValueOnce(new Error("base injoignable"))
    await expect(EmployeesServicesImpl.delete("employee-id")).rejects.toThrow(
      "base injoignable"
    )
    expect(adapter.deleteUser).toHaveBeenCalledTimes(1)

    read.findById.mockResolvedValue({ employee, account: null })
    await EmployeesServicesImpl.delete("employee-id")
    expect(adapter.deleteUser).toHaveBeenCalledTimes(1)
    expect(write.archive).toHaveBeenCalledTimes(2)
  })
})

describe("deleteMany", () => {
  // Une fiche par id, avec son propre compte : `user-<id>`.
  const rowFor = (id: string, role: Role | null = agent): EmployeeRow => ({
    employee: { ...employee, id },
    account: accountOf(role, `user-${id}`),
  })
  const serve = (rows: Record<string, EmployeeRow>) =>
    read.findById.mockImplementation(async (id) => rows[id] ?? null)

  test("exige employee:delete ET account:delete : sans la seconde, rien n'est lu ni supprimé", async () => {
    actAs({ ...manager, permissions: ["employee:delete"] })
    await expect(
      EmployeesServicesImpl.deleteMany({ ids: ["a"] })
    ).rejects.toMatchObject({ permission: "account:delete" })
    expect(read.findById).not.toHaveBeenCalled()
    expect(adapter.deleteUser).not.toHaveBeenCalled()
  })

  test("ValidationError pour une sélection vide, trop grande ou mal formée : rien n'est supprimé", async () => {
    for (const dto of [
      { ids: [] },
      { ids: ["a", " "] },
      { ids: Array.from({ length: 101 }, (_, i) => `e${i}`) },
      {},
    ]) {
      await expect(
        EmployeesServicesImpl.deleteMany(dto as never)
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(adapter.deleteUser).not.toHaveBeenCalled()
    expect(write.archive).not.toHaveBeenCalled()
  })

  test("supprime chaque employé (compte puis fiche) et rend les ids traités dans l'ordre demandé", async () => {
    serve({ a: rowFor("a"), b: rowFor("b"), c: rowFor("c") })
    const result = await EmployeesServicesImpl.deleteMany({
      ids: ["c", "a", "b"],
    })

    expect(result).toEqual({ success: ["c", "a", "b"], fail: [] })
    expect(adapter.deleteUser.mock.calls.map(([id]) => id)).toEqual([
      "user-c",
      "user-a",
      "user-b",
    ])
    expect(write.archive.mock.calls.map(([id]) => id)).toEqual(["c", "a", "b"])
  })

  test("un identifiant répété ne compte qu'une fois", async () => {
    serve({ a: rowFor("a") })
    const result = await EmployeesServicesImpl.deleteMany({
      ids: ["a", "a", " a "],
    })
    expect(result).toEqual({ success: ["a"], fail: [] })
    expect(adapter.deleteUser).toHaveBeenCalledTimes(1)
  })

  test("un employé refusé ne bloque pas les autres : sa raison est dans `fail`", async () => {
    serve({
      a: rowFor("a"),
      // Rang supérieur ou égal au sien (Manager) : refusé.
      b: rowFor("b", manager),
      // Sa propre fiche.
      me: {
        employee: { ...employee, id: "me" },
        account: accountOf(agent, "actor-id"),
      },
      d: rowFor("d"),
    })
    actAs(manager, "actor-id")

    const result = await EmployeesServicesImpl.deleteMany({
      ids: ["a", "b", "inconnu", "me", "d"],
    })

    expect(result.success).toEqual(["a", "d"])
    expect(result.fail).toEqual([
      {
        id: "b",
        reason: "Vous ne gérez que les membres de rang inférieur au vôtre.",
      },
      { id: "inconnu", reason: "Employé introuvable." },
      {
        id: "me",
        reason:
          "Cette action ne vise pas votre propre compte : utilisez « Mon profil ».",
      },
    ])
    // Seuls a et d ont perdu leur compte et leur fiche.
    expect(adapter.deleteUser.mock.calls.map(([id]) => id)).toEqual([
      "user-a",
      "user-d",
    ])
    expect(write.archive.mock.calls.map(([id]) => id)).toEqual(["a", "d"])
  })

  test("rien de supprimé : réponse normale, tout est dans `fail` (pas d'erreur levée)", async () => {
    serve({})
    const result = await EmployeesServicesImpl.deleteMany({ ids: ["x", "y"] })
    expect(result).toEqual({
      success: [],
      fail: [
        { id: "x", reason: "Employé introuvable." },
        { id: "y", reason: "Employé introuvable." },
      ],
    })
  })

  test("le dernier Admin est protégé, même au milieu d'une sélection : le décompte voit les suppressions faites", async () => {
    actAs(admin)
    serve({ a1: rowFor("a1", admin), a2: rowFor("a2", admin) })
    // Deux Admin au départ : le premier part, il n'en reste qu'un, le second est refusé.
    read.countAccountsByRoleId.mockResolvedValueOnce(2).mockResolvedValueOnce(1)

    const result = await EmployeesServicesImpl.deleteMany({
      ids: ["a1", "a2"],
    })

    expect(result.success).toEqual(["a1"])
    expect(result.fail).toEqual([
      {
        id: "a2",
        reason:
          "C'est le dernier Admin : il ne peut être ni supprimé ni rétrogradé.",
      },
    ])
    expect(adapter.deleteUser).toHaveBeenCalledTimes(1)
  })

  test("une panne sur un employé : raison générique (aucun détail technique), les autres continuent", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    serve({ a: rowFor("a"), b: rowFor("b"), c: rowFor("c") })
    adapter.deleteUser.mockRejectedValueOnce(
      new Error("Better Auth injoignable")
    )

    const result = await EmployeesServicesImpl.deleteMany({
      ids: ["a", "b", "c"],
    })

    expect(result.success).toEqual(["b", "c"])
    expect(result.fail).toEqual([
      { id: "a", reason: "La suppression a échoué." },
    ])
    // La fiche de l'employé en panne n'a pas été archivée : on peut rejouer.
    expect(write.archive.mock.calls.map(([id]) => id)).toEqual(["b", "c"])
    expect(log).toHaveBeenCalled()
    log.mockRestore()
  })
})

describe("changePassword", () => {
  test("exige account:reset-password", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("account:reset-password")
    )
    await expect(
      EmployeesServicesImpl.changePassword("employee-id")
    ).rejects.toThrow(ForbiddenError)
    expect(accounts.requirePermission).toHaveBeenCalledWith(
      "account:reset-password"
    )
    expect(adapter.updatePassword).not.toHaveBeenCalled()
  })

  test("NotFound si la fiche n'existe pas ; Conflict si elle n'a pas de compte", async () => {
    read.findById.mockResolvedValue(null)
    await expect(
      EmployeesServicesImpl.changePassword("employee-id")
    ).rejects.toBeInstanceOf(NotFound)

    read.findById.mockResolvedValue({ employee, account: null })
    await expect(
      EmployeesServicesImpl.changePassword("employee-id")
    ).rejects.toBeInstanceOf(Conflict)
  })

  test("Conflict pour son propre compte (« Mon profil ») ; Forbidden pour un rang supérieur", async () => {
    actAs(manager, "user-1")
    read.findById.mockResolvedValue(rowOf(manager))
    await expect(
      EmployeesServicesImpl.changePassword("employee-id")
    ).rejects.toBeInstanceOf(Conflict)

    actAs(manager)
    await expect(
      EmployeesServicesImpl.changePassword("employee-id")
    ).rejects.toBeInstanceOf(Forbidden)
    expect(adapter.updatePassword).not.toHaveBeenCalled()
  })

  test("génère un mot de passe temporaire, le hache pour Better Auth, ferme les sessions et le rend", async () => {
    const result = await EmployeesServicesImpl.changePassword("employee-id")

    expect(result.temporaryPassword).toMatch(/^[A-Za-z0-9]{20}$/)
    expect(adapter.updatePassword).toHaveBeenCalledWith(
      "user-1",
      `hash:${result.temporaryPassword}`
    )
    expect(adapter.deleteUserSessions).toHaveBeenCalledWith("user-1")
    expect(adapter.updatePassword.mock.invocationCallOrder[0]).toBeLessThan(
      adapter.deleteUserSessions.mock.invocationCallOrder[0]
    )
  })

  test("deux appels ne donnent pas le même mot de passe", async () => {
    const first = await EmployeesServicesImpl.changePassword("employee-id")
    const second = await EmployeesServicesImpl.changePassword("employee-id")
    expect(first.temporaryPassword).not.toBe(second.temporaryPassword)
  })

  test("crée le compte credential quand le compte n'en a pas", async () => {
    adapter.findCredentialAccount.mockResolvedValue(null)
    const { temporaryPassword } =
      await EmployeesServicesImpl.changePassword("employee-id")
    expect(adapter.updatePassword).not.toHaveBeenCalled()
    expect(adapter.linkAccount).toHaveBeenCalledWith({
      userId: "user-1",
      providerId: "credential",
      accountId: "user-1",
      password: `hash:${temporaryPassword}`,
    })
  })
})

describe("updatePhoto", () => {
  const image = {
    id: "media-new",
    key: "photos/new.png",
    mimetype: "image/png",
  }
  const previous = { id: "media-old", key: "photos/old.png" }

  beforeEach(() => {
    medias.getById.mockImplementation(async (id) => {
      if (id === image.id) return image as never
      if (id === previous.id) return previous as never
      throw new NotFound("Fichier introuvable.")
    })
  })

  test("exige employee:update-photo", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("employee:update-photo")
    )
    await expect(
      EmployeesServicesImpl.updatePhoto("employee-id", { photoId: image.id })
    ).rejects.toThrow(ForbiddenError)
    expect(write.setPhoto).not.toHaveBeenCalled()
  })

  test("NotFound pour une fiche ou un média inconnus : rien n'est écrit", async () => {
    await expect(
      EmployeesServicesImpl.updatePhoto("employee-id", { photoId: "inconnu" })
    ).rejects.toBeInstanceOf(NotFound)
    read.findById.mockResolvedValue(null)
    await expect(
      EmployeesServicesImpl.updatePhoto("employee-id", { photoId: image.id })
    ).rejects.toBeInstanceOf(NotFound)
    expect(write.setPhoto).not.toHaveBeenCalled()
  })

  test("BadRequest si le fichier n'est pas une image", async () => {
    medias.getById.mockResolvedValue({
      ...image,
      mimetype: "application/pdf",
    } as never)
    await expect(
      EmployeesServicesImpl.updatePhoto("employee-id", { photoId: image.id })
    ).rejects.toBeInstanceOf(BadRequest)
    expect(write.setPhoto).not.toHaveBeenCalled()
  })

  test("Forbidden pour un rang supérieur ; autorisé pour sa propre photo", async () => {
    read.findById.mockResolvedValue(rowOf(manager))
    await expect(
      EmployeesServicesImpl.updatePhoto("employee-id", { photoId: image.id })
    ).rejects.toBeInstanceOf(Forbidden)

    actAs(manager, "user-1")
    await EmployeesServicesImpl.updatePhoto("employee-id", {
      photoId: image.id,
    })
    expect(write.setPhoto).toHaveBeenCalledWith("employee-id", image.id)
  })

  test("pose la photo ; sans ancienne photo, rien à nettoyer", async () => {
    await EmployeesServicesImpl.updatePhoto("employee-id", {
      photoId: image.id,
    })
    expect(write.setPhoto).toHaveBeenCalledWith("employee-id", image.id)
    expect(medias.deleteWithFileByKey).not.toHaveBeenCalled()
  })

  test("remplacer la photo supprime l'ancienne (fichier et ligne), après avoir posé la nouvelle", async () => {
    read.findById.mockResolvedValue(rowOf(agent, { photoId: previous.id }))
    await EmployeesServicesImpl.updatePhoto("employee-id", {
      photoId: image.id,
    })

    expect(medias.deleteWithFileByKey).toHaveBeenCalledWith(previous.key)
    expect(write.setPhoto.mock.invocationCallOrder[0]).toBeLessThan(
      medias.deleteWithFileByKey.mock.invocationCallOrder[0]
    )
  })

  test("`null` retire la photo et supprime l'ancienne", async () => {
    read.findById.mockResolvedValue(rowOf(agent, { photoId: previous.id }))
    await EmployeesServicesImpl.updatePhoto("employee-id", { photoId: null })
    expect(write.setPhoto).toHaveBeenCalledWith("employee-id", null)
    expect(medias.deleteWithFileByKey).toHaveBeenCalledWith(previous.key)
  })

  test("la même photo : rien n'est écrit ni supprimé", async () => {
    read.findById.mockResolvedValue(rowOf(agent, { photoId: image.id }))
    await EmployeesServicesImpl.updatePhoto("employee-id", {
      photoId: image.id,
    })
    expect(write.setPhoto).not.toHaveBeenCalled()
    expect(medias.deleteWithFileByKey).not.toHaveBeenCalled()
  })

  test("un échec du nettoyage de l'ancienne photo ne fait pas échouer la mise à jour", async () => {
    read.findById.mockResolvedValue(rowOf(agent, { photoId: previous.id }))
    medias.deleteWithFileByKey.mockRejectedValue(new Error("S3 injoignable"))
    await expect(
      EmployeesServicesImpl.updatePhoto("employee-id", { photoId: image.id })
    ).resolves.toBeDefined()
    expect(write.setPhoto).toHaveBeenCalledWith("employee-id", image.id)
  })
})

describe("changeRole", () => {
  test("exige account:assign-role", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("account:assign-role")
    )
    await expect(
      EmployeesServicesImpl.changeRole("employee-id", { roleId: "agent" })
    ).rejects.toThrow(ForbiddenError)
    expect(adapter.updateUser).not.toHaveBeenCalled()
  })

  test("ValidationError sans grade ; NotFound pour une fiche ou un grade inconnus", async () => {
    await expect(
      EmployeesServicesImpl.changeRole("employee-id", { roleId: " " })
    ).rejects.toBeInstanceOf(ValidationError)

    await expect(
      EmployeesServicesImpl.changeRole("employee-id", { roleId: "inconnu" })
    ).rejects.toBeInstanceOf(NotFound)

    read.findById.mockResolvedValue(null)
    await expect(
      EmployeesServicesImpl.changeRole("employee-id", { roleId: "agent" })
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("Conflict pour une fiche sans compte, ou pour son propre grade", async () => {
    read.findById.mockResolvedValue({ employee, account: null })
    await expect(
      EmployeesServicesImpl.changeRole("employee-id", { roleId: "agent" })
    ).rejects.toBeInstanceOf(Conflict)

    actAs(manager, "user-1")
    read.findById.mockResolvedValue(rowOf(manager))
    await expect(
      EmployeesServicesImpl.changeRole("employee-id", { roleId: "agent" })
    ).rejects.toBeInstanceOf(Conflict)
    expect(adapter.updateUser).not.toHaveBeenCalled()
  })

  test("Forbidden pour un employé de rang supérieur ou égal", async () => {
    read.findById.mockResolvedValue(rowOf(manager))
    await expect(
      EmployeesServicesImpl.changeRole("employee-id", { roleId: "agent" })
    ).rejects.toBeInstanceOf(Forbidden)
  })

  test.each([
    ["un grade de même rang", "manager"],
    ["le grade Patron", "patron"],
    ["un grade avec un droit qu'on n'a pas", "powerful"],
  ])("Forbidden pour attribuer %s", async (_, roleId) => {
    await expect(
      EmployeesServicesImpl.changeRole("employee-id", { roleId })
    ).rejects.toBeInstanceOf(Forbidden)
    expect(adapter.updateUser).not.toHaveBeenCalled()
  })

  test("change le rôle du compte par Better Auth et rend la fiche relue", async () => {
    read.findById.mockResolvedValue(rowOf(powerful))
    const result = await EmployeesServicesImpl.changeRole("employee-id", {
      roleId: "agent",
    })
    expect(adapter.updateUser).toHaveBeenCalledWith("user-1", {
      roleId: "agent",
    })
    expect(result.id).toBe("employee-id")
  })

  test("le même grade : rien n'est écrit", async () => {
    await EmployeesServicesImpl.changeRole("employee-id", { roleId: "agent" })
    expect(adapter.updateUser).not.toHaveBeenCalled()
  })

  test("le dernier Admin n'est pas rétrogradé", async () => {
    actAs(admin)
    read.findById.mockResolvedValue(rowOf(admin))
    read.countAccountsByRoleId.mockResolvedValue(1)
    await expect(
      EmployeesServicesImpl.changeRole("employee-id", { roleId: "agent" })
    ).rejects.toBeInstanceOf(Conflict)
    expect(adapter.updateUser).not.toHaveBeenCalled()
  })

  test("un Admin peut rétrograder un autre Admin quand il y en a plusieurs", async () => {
    actAs(admin)
    read.findById.mockResolvedValue(rowOf(admin))
    read.countAccountsByRoleId.mockResolvedValue(2)
    await EmployeesServicesImpl.changeRole("employee-id", { roleId: "agent" })
    expect(adapter.updateUser).toHaveBeenCalledWith("user-1", {
      roleId: "agent",
    })
  })
})

describe("ban", () => {
  test("ne fait rien pour l'instant : ni vérification, ni compte touché, rend void", async () => {
    await expect(
      EmployeesServicesImpl.ban("employee-id", "Abus constaté")
    ).resolves.toBeUndefined()
    expect(accounts.requirePermission).not.toHaveBeenCalled()
    expect(read.findById).not.toHaveBeenCalled()
    expect(adapter.updateUser).not.toHaveBeenCalled()
  })
})
