// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import {
  BadRequest,
  Conflict,
  Forbidden,
  NotFound,
} from "@/core/http/http-errors"
import type {
  EmployeeSuspensionsSqlInfer,
  EmployeesSqlInfer,
} from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { AuditServicesImpl } from "@/features/audit/services"
import { MediasServicesImpl } from "@/features/medias/services"
import type { Role } from "@/features/roles/dto/schema"
import {
  ALL_PERMISSIONS,
  OPT_IN_PERMISSIONS,
  SYSTEM_ONLY_PERMISSIONS,
} from "@/features/roles/entities/permissions"
import { RolesServicesImpl } from "@/features/roles/services"
import { StorageServicesImpl } from "@/features/storage/services"
import { ZonesServicesImpl } from "@/features/zones/services"
import {
  ForbiddenError,
  UnauthenticatedError,
  ValidationError,
} from "@/lib/errors"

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

// Le journal d'audit : l'écriture est une simulation (aucune base ici).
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
// Le stockage : le service lui demande l'adresse signée de la photo (aucun appel réel à S3).
vi.mock("@/features/storage/services", () => ({
  StorageServicesImpl: { presign: vi.fn() },
}))
// Les zones de l'affectation : le service vérifie chacune par `ZonesServicesImpl.getById` (aucune base ici).
vi.mock("@/features/zones/services", () => ({
  ZonesServicesImpl: { getById: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  EmployeesReadRepositoriesImpl: {
    findByUserId: vi.fn(),
    findSectors: vi.fn(),
    findZones: vi.fn(),
    findById: vi.fn(),
    findPage: vi.fn(),
    findTeamPage: vi.fn(),
    findSectorsByEmployeeIds: vi.fn(),
    findZonesByEmployeeIds: vi.fn(),
    countAccountsByRoleId: vi.fn(),
    findSignedInAccounts: vi.fn(),
    existsAccountByEmail: vi.fn(),
    findSuspensionsByEmployeeId: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  EmployeesWriteRepositoriesImpl: {
    updateProfile: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setPhoto: vi.fn(),
    archive: vi.fn(),
    createSuspension: vi.fn(),
    endSuspensions: vi.fn(),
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
const audit = vi.mocked(AuditServicesImpl)
const medias = vi.mocked(MediasServicesImpl)
const storage = vi.mocked(StorageServicesImpl)
const zones = vi.mocked(ZonesServicesImpl)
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
    (permission) =>
      !SYSTEM_ONLY_PERMISSIONS.includes(permission) &&
      !OPT_IN_PERMISSIONS.includes(permission)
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
  const actor = {
    id,
    name: "Acteur Test",
    email: "acteur@dynasty8.us",
    employeeId: "actor-employee-id",
    role,
  }
  accounts.requirePermission.mockResolvedValue(actor)
  // `grades` lit la session et vérifie lui-même l'un de ses deux droits.
  accounts.requireUser.mockResolvedValue(actor)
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

// `suspended` : le repository l'a lu dans l'historique (suspension en cours : sans fin, ou fin pas
// atteinte) ; le service ne refait pas ce calcul.
function accountOf(role: Role | null, id = "user-1", suspended = false) {
  return {
    id,
    email: "dominic.weston@dynasty8.us",
    suspended,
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
  return {
    employee: { ...employee, ...overrides },
    photoKey: null,
    account: accountOf(role),
  }
}

// Les zones d'une affectation, telles que la lecture les rend (identifiant et nom).
const NORD = { id: "zone-nord", name: "Nord" }
const SUD = { id: "zone-sud", name: "Sud" }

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
  read.findZones.mockResolvedValue([NORD])
  read.findZonesByEmployeeIds.mockResolvedValue({})
  zones.getById.mockResolvedValue({} as never)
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
  test.each([
    ["aucune suspension en cours", false],
    ["une suspension en cours", true],
  ])("%s → suspended = %s", async (_, suspended) => {
    read.findById.mockResolvedValue({
      employee,
      photoKey: null,
      account: accountOf(agent, "user-1", suspended),
    })
    const result = await EmployeesServicesImpl.getById("employee-id")
    expect(result.account?.suspended).toBe(suspended)
    // Le compte ne porte aucun blocage : rien de tel ne sort du service.
    expect(result.account).not.toHaveProperty("banned")
  })
})

describe("photo (adresse signée)", () => {
  const SIGNED = "https://stockage.test/photos/1.jpg?signature=abc"

  beforeEach(() => {
    storage.presign.mockResolvedValue({
      key: "photos/1.jpg",
      method: "GET",
      url: SIGNED,
      headers: {},
      expiresAt: new Date(Date.now() + 3600_000),
    })
  })

  test("avec une photo : l'adresse est signée en lecture, une heure", async () => {
    read.findById.mockResolvedValue({
      ...rowOf(),
      photoKey: "photos/1.jpg",
    })
    const result = await EmployeesServicesImpl.getById("employee-id")
    expect(result.photoUrl).toBe(SIGNED)
    expect(storage.presign).toHaveBeenCalledWith({
      key: "photos/1.jpg",
      operation: "download",
      expiresIn: 3600,
    })
  })

  test("sans photo : pas d'adresse, le stockage n'est pas sollicité", async () => {
    const result = await EmployeesServicesImpl.getById("employee-id")
    expect(result.photoUrl).toBeNull()
    expect(storage.presign).not.toHaveBeenCalled()
  })

  test("une signature qui échoue : l'employé s'affiche sans photo, l'erreur est journalisée", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    storage.presign.mockRejectedValue(new Error("S3 mal configuré"))
    read.findById.mockResolvedValue({
      ...rowOf(),
      photoKey: "photos/1.jpg",
    })

    const result = await EmployeesServicesImpl.getById("employee-id")

    expect(result.photoUrl).toBeNull()
    expect(result.id).toBe("employee-id")
    expect(log).toHaveBeenCalled()
    log.mockRestore()
  })

  test("la liste signe la photo de chaque employé qui en a une", async () => {
    read.findPage.mockResolvedValue({
      rows: [
        { ...rowOf(), photoKey: "photos/1.jpg" },
        {
          ...rowOf(agent, { id: "no-photo" }),
          photoKey: null,
        },
      ],
      total: 2,
      totalPage: 1,
    })
    read.findSectorsByEmployeeIds.mockResolvedValue({})

    const { items } = await EmployeesServicesImpl.collections()

    expect(items.map(({ photoUrl }) => photoUrl)).toEqual([SIGNED, null])
    expect(storage.presign).toHaveBeenCalledTimes(1)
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
    expect(accounts.requireUser).toHaveBeenCalled()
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

  test("account:read suffit (page Comptes), sans employee:read", async () => {
    actAs({ ...agent, permissions: ["account:read"] })
    expect(await EmployeesServicesImpl.grades()).toHaveLength(5)
  })

  test("ni employee:read ni account:read (ou sans rôle) : Forbidden, sans lire les rôles", async () => {
    for (const role of [agent, null]) {
      actAs(role)
      await expect(EmployeesServicesImpl.grades()).rejects.toThrow(
        ForbiddenError
      )
    }
    expect(RolesServicesImpl.list).not.toHaveBeenCalled()
  })

  test("sans session : UnauthenticatedError", async () => {
    accounts.requireUser.mockRejectedValue(new UnauthenticatedError())
    await expect(EmployeesServicesImpl.grades()).rejects.toThrow(
      UnauthenticatedError
    )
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
      zones: [NORD],
      photoId: null,
      photoUrl: null,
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
          photoKey: null,
          account: null,
        },
      ],
      total: 41,
      totalPage: 3,
    })
    read.findSectorsByEmployeeIds.mockResolvedValue({
      "employee-id": ["San Andreas", "Blaine County"],
    })
    read.findZonesByEmployeeIds.mockResolvedValue({
      "employee-id": [NORD, SUD],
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
      }),
      // Les comptes du rôle système (Admin) ne sont jamais listés.
      { excludeRoleKinds: ["system"] }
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
    // L'affectation vient d'une seule lecture pour toute la page ; une fiche sans zone rend `[]`.
    expect(read.findZonesByEmployeeIds).toHaveBeenCalledTimes(1)
    expect(read.findZonesByEmployeeIds).toHaveBeenCalledWith([
      "employee-id",
      "other-id",
    ])
    expect(page.items.map((item) => item.zones)).toEqual([[NORD, SUD], []])
    expect(page.items[1].account).toBeNull()
  })
})

describe("collections — filtre par zone", () => {
  test("`zoneIds` (texte à virgules ou tableau) est transmis au repository, sans doublon", async () => {
    read.findPage.mockResolvedValue({ rows: [], total: 0, totalPage: 0 })

    await EmployeesServicesImpl.collections({ zoneIds: "zone-nord,zone-sud" })
    expect(read.findPage).toHaveBeenLastCalledWith(
      expect.objectContaining({ zoneIds: ["zone-nord", "zone-sud"] }),
      { excludeRoleKinds: ["system"] }
    )

    await EmployeesServicesImpl.collections({
      zoneIds: ["zone-sud", "zone-sud"],
    })
    expect(read.findPage).toHaveBeenLastCalledWith(
      expect.objectContaining({ zoneIds: ["zone-sud"] }),
      { excludeRoleKinds: ["system"] }
    )
  })

  test("sans `zoneIds`, aucun filtre de zone n'est transmis", async () => {
    read.findPage.mockResolvedValue({ rows: [], total: 0, totalPage: 0 })
    await EmployeesServicesImpl.collections()
    expect(read.findPage.mock.lastCall?.[0]).not.toHaveProperty("zoneIds")
  })

  test("ValidationError sur une zone vide : aucune lecture", async () => {
    await expect(
      EmployeesServicesImpl.collections({ zoneIds: [""] })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findPage).not.toHaveBeenCalled()
  })
})

describe("team (trombinoscope)", () => {
  const SIGNED = "https://stockage.test/photos/1.jpg?signature=abc"

  beforeEach(() => {
    accounts.requireUser.mockResolvedValue({
      id: "actor-id",
      name: "Acteur Test",
      email: "acteur@dynasty8.us",
      employeeId: "actor-employee-id",
      role: employe,
    })
    storage.presign.mockResolvedValue({
      key: "photos/1.jpg",
      method: "GET",
      url: SIGNED,
      headers: {},
      expiresAt: new Date(Date.now() + 3600_000),
    })
    read.findTeamPage.mockResolvedValue({ rows: [], total: 0, totalPage: 0 })
  })

  test("une session suffit : aucune permission n'est exigée, même pour le grade d'entrée", async () => {
    await EmployeesServicesImpl.team()
    expect(accounts.requireUser).toHaveBeenCalled()
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })

  test("sans session : UnauthenticatedError, rien n'est lu", async () => {
    accounts.requireUser.mockRejectedValue(new UnauthenticatedError())
    await expect(EmployeesServicesImpl.team()).rejects.toBeInstanceOf(
      UnauthenticatedError
    )
    expect(read.findTeamPage).not.toHaveBeenCalled()
  })

  test("ValidationError pour une requête invalide (tri inconnu, page nulle), rien n'est lu", async () => {
    await expect(
      EmployeesServicesImpl.team({ orderBy: "iban" as never })
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      EmployeesServicesImpl.team({ page: 0 })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findTeamPage).not.toHaveBeenCalled()
  })

  test("sans argument : par date de création décroissante, première page, 25 membres, sans recherche", async () => {
    await EmployeesServicesImpl.team()
    expect(read.findTeamPage).toHaveBeenCalledWith({
      page: 1,
      pageSize: 25,
      search: "",
      orderBy: "createdAt",
      orderDirection: "desc",
    })
  })

  test("passe la recherche et la page demandées, en texte comme en nombre", async () => {
    read.findTeamPage.mockResolvedValue({ rows: [], total: 41, totalPage: 3 })
    const page = await EmployeesServicesImpl.team({
      page: "2",
      pageSize: "15",
      search: "  weston  ",
      orderDirection: "desc",
    })
    expect(read.findTeamPage).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 2,
        pageSize: 15,
        search: "weston",
        orderDirection: "desc",
      })
    )
    expect(page).toMatchObject({
      items: [],
      total: 41,
      page: 2,
      pageSize: 15,
      pageCount: 3,
    })
  })

  test("un membre ne porte que ce que la carte affiche : ni IBAN, ni naissance, ni compte, ni dates", async () => {
    read.findTeamPage.mockResolvedValue({
      rows: [{ ...rowOf(agent), photoKey: "photos/1.jpg" }],
      total: 1,
      totalPage: 1,
    })

    const { items } = await EmployeesServicesImpl.team()

    expect(items).toEqual([
      {
        id: "employee-id",
        firstName: "Dominic",
        lastName: "Weston",
        phone: "555-1728",
        photoUrl: SIGNED,
        role: {
          id: "agent",
          name: "Agent immobilier",
          level: 5,
          kind: "custom",
        },
      },
    ])
  })

  test("une fiche sans compte, sans téléphone ni photo : grade null, numéro vide, pas d'adresse", async () => {
    read.findTeamPage.mockResolvedValue({
      rows: [
        {
          employee: { ...employee, userId: null, phone: null },
          photoKey: null,
          account: null,
        },
      ],
      total: 1,
      totalPage: 1,
    })

    const { items } = await EmployeesServicesImpl.team()

    expect(items[0]).toMatchObject({ role: null, phone: "", photoUrl: null })
    expect(storage.presign).not.toHaveBeenCalled()
  })

  test("une signature qui échoue : le membre s'affiche sans photo, la page ne tombe pas", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    storage.presign.mockRejectedValue(new Error("S3 mal configuré"))
    read.findTeamPage.mockResolvedValue({
      rows: [{ ...rowOf(), photoKey: "photos/1.jpg" }],
      total: 1,
      totalPage: 1,
    })

    const { items } = await EmployeesServicesImpl.team()

    expect(items[0]).toMatchObject({ id: "employee-id", photoUrl: null })
    expect(log).toHaveBeenCalled()
    log.mockRestore()
  })
})

describe("checkLogin (vérifier un identifiant)", () => {
  test("exige employee:create ET account:create : sans la seconde, la base n'est pas lue", async () => {
    actAs({ ...manager, permissions: ["employee:create"] })
    await expect(
      EmployeesServicesImpl.checkLogin({ login: "marc.dupont" })
    ).rejects.toMatchObject({ permission: "account:create" })
    expect(read.existsAccountByEmail).not.toHaveBeenCalled()
  })

  test("sans la première permission, l'acteur est refusé avant toute lecture", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("employee:create")
    )
    await expect(
      EmployeesServicesImpl.checkLogin({ login: "marc.dupont" })
    ).rejects.toThrow(ForbiddenError)
    expect(accounts.requirePermission).toHaveBeenCalledWith("employee:create")
    expect(read.existsAccountByEmail).not.toHaveBeenCalled()
  })

  test("identifiant libre : rend l'email qu'il donnerait, sans rien créer", async () => {
    read.existsAccountByEmail.mockResolvedValue(false)
    await expect(
      EmployeesServicesImpl.checkLogin({ login: "marc.dupont" })
    ).resolves.toEqual({ email: "marc.dupont@dynasty8.us" })
    expect(read.existsAccountByEmail).toHaveBeenCalledWith(
      "marc.dupont@dynasty8.us"
    )
    expect(adapter.createUser).not.toHaveBeenCalled()
    expect(write.create).not.toHaveBeenCalled()
  })

  test("identifiant déjà pris : Conflict avec le même message que la création", async () => {
    read.existsAccountByEmail.mockResolvedValue(true)
    const error = await EmployeesServicesImpl.checkLogin({
      login: "marc.dupont",
    }).catch((caught) => caught)
    expect(error).toBeInstanceOf(Conflict)
    expect(error.message).toBe("Cet email est déjà utilisé.")
  })

  test("même règle que `create` : celui qui refuse ici refuse là", async () => {
    read.existsAccountByEmail.mockResolvedValue(true)
    const checked = await EmployeesServicesImpl.checkLogin({
      login: "marc.dupont",
    }).catch((caught) => caught)
    const created = await EmployeesServicesImpl.create({
      ...validCreate,
      login: "marc.dupont",
    }).catch((caught) => caught)
    expect(created).toBeInstanceOf(Conflict)
    expect(created.message).toBe(checked.message)
  })

  test("l'identifiant est mis en minuscules et sans espaces autour, comme à la création", async () => {
    read.existsAccountByEmail.mockResolvedValue(false)
    const { email } = await EmployeesServicesImpl.checkLogin({
      login: "  Marc.Dupont ",
    })
    expect(email).toBe("marc.dupont@dynasty8.us")
    expect(read.existsAccountByEmail).toHaveBeenCalledWith(
      "marc.dupont@dynasty8.us"
    )
  })

  test.each([
    ["vide", ""],
    ["des espaces seulement", "   "],
    ["absent", undefined],
    ["un email entier", "marc@exemple.fr"],
    ["des caractères refusés", "marc dupont"],
    ["un séparateur au bord", ".marc"],
    ["trop long", "a".repeat(41)],
  ])(
    "ValidationError pour un identifiant %s : la base n'est pas lue",
    async (_, login) => {
      await expect(
        EmployeesServicesImpl.checkLogin({ login } as never)
      ).rejects.toBeInstanceOf(ValidationError)
      expect(read.existsAccountByEmail).not.toHaveBeenCalled()
    }
  )

  test("le message d'un identifiant vide est écrit pour l'utilisateur", async () => {
    const error = await EmployeesServicesImpl.checkLogin({
      login: "",
    }).catch((caught) => caught)
    expect(error.message).toContain("Saisissez l'identifiant.")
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
      ["San Andreas", "Blaine County"],
      []
    )
    expect(adapter.linkAccount.mock.invocationCallOrder[0]).toBeLessThan(
      write.create.mock.invocationCallOrder[0]
    )
  })

  test("une date de création fournie (reprise de la V1) date la fiche et sa dernière modification", async () => {
    await EmployeesServicesImpl.create({
      ...validCreate,
      createdAt: "2024-11-09T09:17:54.000Z",
    })
    const date = new Date("2024-11-09T09:17:54.000Z")
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({ createdAt: date, updatedAt: date }),
      [],
      []
    )
  })

  test("sans date de création, le repository n'en reçoit pas", async () => {
    await EmployeesServicesImpl.create(validCreate)
    const row = write.create.mock.calls.at(-1)?.[0]
    expect(row).not.toHaveProperty("createdAt")
    expect(row).not.toHaveProperty("updatedAt")
  })

  test("une date de création dans le futur est refusée : ni compte ni fiche", async () => {
    await expect(
      EmployeesServicesImpl.create({
        ...validCreate,
        createdAt: "2999-01-01T00:00:00.000Z",
      })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(adapter.createUser).not.toHaveBeenCalled()
    expect(write.create).not.toHaveBeenCalled()
  })

  test("un IBAN ou une date vides s'écrivent null", async () => {
    await EmployeesServicesImpl.create({
      ...validCreate,
      iban: "",
      birthDate: "",
    })
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({ iban: null, birthDate: null }),
      [],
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
    read.findById.mockResolvedValue({ employee, photoKey: null, account: null })
    await EmployeesServicesImpl.update("employee-id", { phone: "555-0000" })
    expect(write.update).toHaveBeenCalledTimes(1)
    expect(adapter.updateUser).not.toHaveBeenCalled()
  })

  test("n'écrit que les champs envoyés ; vider l'IBAN ou la date l'efface (null)", async () => {
    await EmployeesServicesImpl.update("employee-id", { phone: "555-0000" })
    expect(write.update).toHaveBeenLastCalledWith(
      "employee-id",
      { phone: "555-0000" },
      undefined,
      undefined
    )

    await EmployeesServicesImpl.update("employee-id", {
      iban: "",
      birthDate: "",
    })
    expect(write.update).toHaveBeenLastCalledWith(
      "employee-id",
      { iban: null, birthDate: null },
      undefined,
      undefined
    )
  })

  test("les secteurs envoyés remplacent les anciens, doublons retirés", async () => {
    await EmployeesServicesImpl.update("employee-id", {
      sectors: ["Blaine County", "Blaine County"],
    })
    expect(write.update).toHaveBeenCalledWith(
      "employee-id",
      {},
      ["Blaine County"],
      undefined
    )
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

describe("affectation (zones)", () => {
  test("create : chaque zone est vérifiée, les doublons retirés, et l'affectation écrite avec la fiche", async () => {
    await EmployeesServicesImpl.create({
      ...validCreate,
      zoneIds: ["zone-nord", " zone-sud ", "zone-nord"],
    })

    expect(zones.getById).toHaveBeenCalledTimes(2)
    expect(zones.getById).toHaveBeenCalledWith("zone-nord")
    expect(zones.getById).toHaveBeenCalledWith("zone-sud")
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "new-user-id" }),
      [],
      ["zone-nord", "zone-sud"]
    )
  })

  test("create sans affectation : aucune zone vérifiée, une liste vide écrite", async () => {
    await EmployeesServicesImpl.create(validCreate)
    expect(zones.getById).not.toHaveBeenCalled()
    expect(write.create).toHaveBeenCalledWith(expect.anything(), [], [])
  })

  test("create : une zone inconnue (ou supprimée) est un BadRequest, avant tout compte ni fiche", async () => {
    zones.getById.mockRejectedValue(new NotFound("Zone introuvable."))
    await expect(
      EmployeesServicesImpl.create({ ...validCreate, zoneIds: ["ghost"] })
    ).rejects.toBeInstanceOf(BadRequest)
    expect(adapter.createUser).not.toHaveBeenCalled()
    expect(write.create).not.toHaveBeenCalled()
  })

  test("create : sans `zone:read`, l'affectation est refusée (Forbidden), rien n'est créé", async () => {
    zones.getById.mockRejectedValue(new ForbiddenError("zone:read"))
    await expect(
      EmployeesServicesImpl.create({ ...validCreate, zoneIds: ["zone-nord"] })
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(adapter.createUser).not.toHaveBeenCalled()
    expect(write.create).not.toHaveBeenCalled()
  })

  test("create : plus de 20 zones est une ValidationError, sans vérification", async () => {
    await expect(
      EmployeesServicesImpl.create({
        ...validCreate,
        zoneIds: Array.from({ length: 21 }, (_, index) => `zone-${index}`),
      })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(zones.getById).not.toHaveBeenCalled()
  })

  test("update : les zones envoyées remplacent l'affectation, doublons retirés", async () => {
    await EmployeesServicesImpl.update("employee-id", {
      zoneIds: ["zone-sud", "zone-sud", "zone-nord"],
    })
    expect(zones.getById).toHaveBeenCalledTimes(2)
    expect(write.update).toHaveBeenCalledWith("employee-id", {}, undefined, [
      "zone-sud",
      "zone-nord",
    ])
  })

  test("update : une liste vide efface l'affectation, sans vérifier aucune zone", async () => {
    await EmployeesServicesImpl.update("employee-id", { zoneIds: [] })
    expect(zones.getById).not.toHaveBeenCalled()
    expect(write.update).toHaveBeenCalledWith("employee-id", {}, undefined, [])
  })

  test("update sans `zoneIds` : l'affectation n'est pas touchée", async () => {
    await EmployeesServicesImpl.update("employee-id", { phone: "555-0000" })
    expect(zones.getById).not.toHaveBeenCalled()
    expect(write.update.mock.lastCall?.[3]).toBeUndefined()
  })

  test("update : une zone inconnue est un BadRequest, rien n'est écrit", async () => {
    zones.getById.mockRejectedValue(new NotFound("Zone introuvable."))
    await expect(
      EmployeesServicesImpl.update("employee-id", { zoneIds: ["ghost"] })
    ).rejects.toBeInstanceOf(BadRequest)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("update : le rang de l'employé est contrôlé avant les zones", async () => {
    read.findById.mockResolvedValue(rowOf(manager))
    await expect(
      EmployeesServicesImpl.update("employee-id", { zoneIds: ["zone-nord"] })
    ).rejects.toBeInstanceOf(Forbidden)
    expect(zones.getById).not.toHaveBeenCalled()
    expect(write.update).not.toHaveBeenCalled()
  })

  test("la fiche rendue après une écriture porte l'affectation lue en base", async () => {
    read.findZones.mockResolvedValue([SUD])
    const employeeAfter = await EmployeesServicesImpl.update("employee-id", {
      zoneIds: ["zone-sud"],
    })
    expect(read.findZones).toHaveBeenCalledWith("employee-id")
    expect(employeeAfter.zones).toEqual([SUD])
  })

  test("un employé sans affectation rend `zones: []`, jamais null", async () => {
    read.findZones.mockResolvedValue([])
    expect((await EmployeesServicesImpl.getById("employee-id")).zones).toEqual(
      []
    )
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

    read.findById.mockResolvedValue({ employee, photoKey: null, account: null })
    await EmployeesServicesImpl.delete("employee-id")
    expect(adapter.deleteUser).toHaveBeenCalledTimes(1)
    expect(write.archive).toHaveBeenCalledTimes(2)
  })
})

describe("deleteMany", () => {
  // Une fiche par id, avec son propre compte : `user-<id>`.
  const rowFor = (id: string, role: Role | null = agent): EmployeeRow => ({
    employee: { ...employee, id },
    photoKey: null,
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
        photoKey: null,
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

describe("revokeSessionsMany", () => {
  test("exige account:revoke-sessions : sans lui, rien n'est lu ni fermé", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("account:revoke-sessions")
    )
    await expect(
      EmployeesServicesImpl.revokeSessionsMany({ ids: ["a"] })
    ).rejects.toThrow(ForbiddenError)
    expect(read.findById).not.toHaveBeenCalled()
    expect(adapter.deleteUserSessions).not.toHaveBeenCalled()
  })

  test("ValidationError : sélection vide", async () => {
    await expect(
      EmployeesServicesImpl.revokeSessionsMany({ ids: [] })
    ).rejects.toBeInstanceOf(ValidationError)
  })

  test("un par un : chaque refus devient une raison, sans empêcher les autres", async () => {
    const rows: Record<string, EmployeeRow | null> = {
      a: rowOf(agent, { id: "a" }),
      self: {
        ...rowOf(agent, { id: "self" }),
        account: accountOf(agent, "actor-id"),
      },
      higher: rowOf(manager, { id: "higher" }),
      none: null,
    }
    read.findById.mockImplementation(async (id) => rows[id] ?? null)

    const result = await EmployeesServicesImpl.revokeSessionsMany({
      ids: ["a", "self", "higher", "none"],
    })

    expect(result.success).toEqual(["a"])
    expect(result.fail.map(({ id }) => id)).toEqual(["self", "higher", "none"])
    expect(adapter.deleteUserSessions).toHaveBeenCalledTimes(1)
    expect(adapter.deleteUserSessions).toHaveBeenCalledWith("user-1")
  })
})

describe("revokeAllSessions", () => {
  test("exige account:revoke-sessions : sans lui, rien n'est lu ni fermé", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("account:revoke-sessions")
    )
    await expect(EmployeesServicesImpl.revokeAllSessions()).rejects.toThrow(
      ForbiddenError
    )
    expect(read.findSignedInAccounts).not.toHaveBeenCalled()
    expect(adapter.deleteUserSessions).not.toHaveBeenCalled()
  })

  test("ferme les sessions des comptes connectés de rang inférieur (et sans rôle), jamais la sienne", async () => {
    actAs(manager, "actor-id")
    read.findSignedInAccounts.mockResolvedValue([
      {
        userId: "actor-id",
        role: { level: 3, kind: "custom" },
        employee: null,
      },
      { userId: "agent-1", role: { level: 5, kind: "custom" }, employee: null },
      {
        userId: "same-rank",
        role: { level: 3, kind: "custom" },
        employee: null,
      },
      {
        userId: "patron-1",
        role: { level: 2, kind: "default" },
        employee: null,
      },
      { userId: "admin-1", role: { level: 1, kind: "system" }, employee: null },
      { userId: "no-role", role: null, employee: null },
    ])

    const result = await EmployeesServicesImpl.revokeAllSessions()

    expect(result).toEqual({ count: 2 })
    expect(adapter.deleteUserSessions.mock.calls).toEqual([
      ["agent-1"],
      ["no-role"],
    ])
  })

  test("un Admin déconnecte tout le monde, sauf lui-même", async () => {
    actAs(admin, "actor-id")
    read.findSignedInAccounts.mockResolvedValue([
      {
        userId: "actor-id",
        role: { level: 1, kind: "system" },
        employee: null,
      },
      { userId: "admin-2", role: { level: 1, kind: "system" }, employee: null },
      {
        userId: "patron-1",
        role: { level: 2, kind: "default" },
        employee: null,
      },
    ])

    expect(await EmployeesServicesImpl.revokeAllSessions()).toEqual({
      count: 2,
    })
    expect(adapter.deleteUserSessions).not.toHaveBeenCalledWith("actor-id")
  })

  test("personne de connecté : 0, rien n'est fermé", async () => {
    read.findSignedInAccounts.mockResolvedValue([])
    expect(await EmployeesServicesImpl.revokeAllSessions()).toEqual({
      count: 0,
    })
    expect(adapter.deleteUserSessions).not.toHaveBeenCalled()
  })
})

describe("revokeSessions", () => {
  test("exige account:revoke-sessions : sans lui, aucune session n'est fermée", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("account:revoke-sessions")
    )
    await expect(
      EmployeesServicesImpl.revokeSessions("employee-id")
    ).rejects.toThrow(ForbiddenError)
    expect(accounts.requirePermission).toHaveBeenCalledWith(
      "account:revoke-sessions"
    )
    expect(adapter.deleteUserSessions).not.toHaveBeenCalled()
  })

  test("NotFound si la fiche n'existe pas ; Conflict si elle n'a pas de compte", async () => {
    read.findById.mockResolvedValue(null)
    await expect(
      EmployeesServicesImpl.revokeSessions("employee-id")
    ).rejects.toBeInstanceOf(NotFound)

    read.findById.mockResolvedValue({ employee, photoKey: null, account: null })
    await expect(
      EmployeesServicesImpl.revokeSessions("employee-id")
    ).rejects.toBeInstanceOf(Conflict)
    expect(adapter.deleteUserSessions).not.toHaveBeenCalled()
  })

  test("Conflict pour son propre compte (« Mon profil ») ; Forbidden pour un rang supérieur", async () => {
    actAs(manager, "user-1")
    read.findById.mockResolvedValue(rowOf(manager))
    await expect(
      EmployeesServicesImpl.revokeSessions("employee-id")
    ).rejects.toBeInstanceOf(Conflict)

    actAs(manager)
    await expect(
      EmployeesServicesImpl.revokeSessions("employee-id")
    ).rejects.toBeInstanceOf(Forbidden)
    expect(adapter.deleteUserSessions).not.toHaveBeenCalled()
  })

  test("ferme toutes les sessions du compte, sans toucher au mot de passe", async () => {
    await EmployeesServicesImpl.revokeSessions("employee-id")
    expect(adapter.deleteUserSessions).toHaveBeenCalledWith("user-1")
    expect(adapter.updatePassword).not.toHaveBeenCalled()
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

    read.findById.mockResolvedValue({ employee, photoKey: null, account: null })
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
    // Par défaut, l'employé de la fiche (`user-1`) change sa propre photo.
    actAs(employe, "user-1")
    medias.getById.mockImplementation(async (id) => {
      if (id === image.id) return image as never
      if (id === previous.id) return previous as never
      throw new NotFound("Fichier introuvable.")
    })
  })

  // La règle (02/11/2026) : l'employé change sa propre photo sans permission ; tout autre exige
  // `employee:update-photo` (que `employee:*` accorde aussi, déplié à la lecture du rôle) et un rang inférieur ;
  // le rôle système a tout le catalogue et gère tous les rangs.
  const lacksPermission = () =>
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("employee:update-photo")
    )

  test("sans session : UnauthenticatedError, rien n'est écrit", async () => {
    accounts.requireUser.mockRejectedValue(new UnauthenticatedError())
    await expect(
      EmployeesServicesImpl.updatePhoto("employee-id", { photoId: image.id })
    ).rejects.toBeInstanceOf(UnauthenticatedError)
    expect(write.setPhoto).not.toHaveBeenCalled()
  })

  test("l'employé change sa propre photo, sans aucune permission", async () => {
    actAs(employe, "user-1")
    lacksPermission()
    await EmployeesServicesImpl.updatePhoto("employee-id", {
      photoId: image.id,
    })
    expect(write.setPhoto).toHaveBeenCalledWith("employee-id", image.id)
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })

  test("un autre employé : `employee:update-photo` suffit, pour un rang inférieur", async () => {
    actAs(manager, "someone-else")
    read.findById.mockResolvedValue(rowOf(agent))
    await EmployeesServicesImpl.updatePhoto("employee-id", {
      photoId: image.id,
    })
    expect(accounts.requirePermission).toHaveBeenCalledWith(
      "employee:update-photo"
    )
    expect(write.setPhoto).toHaveBeenCalledWith("employee-id", image.id)
  })

  test("sans `employee:update-photo`, la photo d'un autre est refusée (ForbiddenError), pour poser comme pour retirer", async () => {
    actAs(agent, "someone-else")
    lacksPermission()
    read.findById.mockResolvedValue(rowOf(employe))
    for (const photoId of [image.id, null]) {
      await expect(
        EmployeesServicesImpl.updatePhoto("employee-id", { photoId })
      ).rejects.toBeInstanceOf(ForbiddenError)
    }
    expect(write.setPhoto).not.toHaveBeenCalled()
    expect(medias.deleteWithFileByKey).not.toHaveBeenCalled()
  })

  test("même avec la permission, on ne gère que les rangs inférieurs : Forbidden pour un rang supérieur ou égal", async () => {
    actAs(manager, "someone-else")
    for (const target of [patron, manager]) {
      read.findById.mockResolvedValue(rowOf(target))
      await expect(
        EmployeesServicesImpl.updatePhoto("employee-id", {
          photoId: image.id,
        })
      ).rejects.toBeInstanceOf(Forbidden)
    }
    expect(write.setPhoto).not.toHaveBeenCalled()
  })

  test("le rôle système change la photo de n'importe quel employé, quel que soit son rang", async () => {
    actAs(admin, "admin-user")
    for (const target of [manager, patron, admin, agent]) {
      write.setPhoto.mockClear()
      read.findById.mockResolvedValue(rowOf(target))
      await EmployeesServicesImpl.updatePhoto("employee-id", {
        photoId: image.id,
      })
      expect(write.setPhoto).toHaveBeenCalledWith("employee-id", image.id)
    }
  })

  test("une fiche sans compte n'a pas de rang : la permission suffit, et sans elle c'est refusé", async () => {
    read.findById.mockResolvedValue({ ...rowOf(agent), account: null })
    actAs(manager, "someone-else")
    await EmployeesServicesImpl.updatePhoto("employee-id", {
      photoId: image.id,
    })
    expect(write.setPhoto).toHaveBeenCalledTimes(1)

    write.setPhoto.mockClear()
    actAs(agent, "someone-else")
    lacksPermission()
    await expect(
      EmployeesServicesImpl.updatePhoto("employee-id", { photoId: image.id })
    ).rejects.toBeInstanceOf(ForbiddenError)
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

  test("un Admin qui remplace la photo d'un employé existant supprime l'ancienne (fichier S3 et ligne `medias`), après avoir posé la nouvelle", async () => {
    actAs(admin, "admin-user")
    read.findById.mockResolvedValue(rowOf(agent, { photoId: previous.id }))
    await EmployeesServicesImpl.updatePhoto("employee-id", {
      photoId: image.id,
    })

    expect(write.setPhoto).toHaveBeenCalledWith("employee-id", image.id)
    expect(medias.deleteWithFileByKey).toHaveBeenCalledTimes(1)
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

  // Décidé le 02/11/2026 : `user.image` (la table `user`) reste `null`. Le shell lit la photo sur la fiche.
  test("ne touche jamais à la table `user` : ni `user.image`, ni la session, pour soi comme pour un autre", async () => {
    await EmployeesServicesImpl.updatePhoto("employee-id", {
      photoId: image.id,
    })

    read.findById.mockResolvedValue(rowOf(agent, { photoId: image.id }))
    await EmployeesServicesImpl.updatePhoto("employee-id", { photoId: null })

    actAs(admin, "admin-user")
    read.findById.mockResolvedValue(rowOf(agent))
    await EmployeesServicesImpl.updatePhoto("employee-id", {
      photoId: image.id,
    })

    expect(write.setPhoto).toHaveBeenCalledTimes(3)
    expect(adapter.updateUser).not.toHaveBeenCalled()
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
    read.findById.mockResolvedValue({ employee, photoKey: null, account: null })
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

describe("changeRoleMany", () => {
  test("exige account:assign-role : sans lui, rien n'est lu ni écrit", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("account:assign-role")
    )
    await expect(
      EmployeesServicesImpl.changeRoleMany({ ids: ["a"], roleId: "agent" })
    ).rejects.toThrow(ForbiddenError)
    expect(read.findById).not.toHaveBeenCalled()
    expect(adapter.updateUser).not.toHaveBeenCalled()
  })

  test("ValidationError : sélection vide, sans grade", async () => {
    for (const dto of [
      { ids: [], roleId: "agent" },
      { ids: ["a"], roleId: " " },
    ]) {
      await expect(
        EmployeesServicesImpl.changeRoleMany(dto)
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(adapter.updateUser).not.toHaveBeenCalled()
  })

  test("le grade est vérifié une fois : inconnu (NotFound) ou trop haut (Forbidden), rien n'est lu", async () => {
    await expect(
      EmployeesServicesImpl.changeRoleMany({ ids: ["a"], roleId: "inconnu" })
    ).rejects.toBeInstanceOf(NotFound)
    await expect(
      EmployeesServicesImpl.changeRoleMany({ ids: ["a"], roleId: "patron" })
    ).rejects.toBeInstanceOf(Forbidden)
    expect(read.findById).not.toHaveBeenCalled()
  })

  test("un par un : chaque refus devient une raison, sans empêcher les autres ; le même grade compte comme réussi", async () => {
    const rows: Record<string, EmployeeRow | null> = {
      a: rowOf(powerful, { id: "a" }),
      self: {
        ...rowOf(agent, { id: "self" }),
        account: accountOf(agent, "actor-id"),
      },
      higher: rowOf(manager, { id: "higher" }),
      none: null,
      same: rowOf(agent, { id: "same" }),
    }
    read.findById.mockImplementation(async (id) => rows[id] ?? null)

    const result = await EmployeesServicesImpl.changeRoleMany({
      ids: ["a", "self", "higher", "none", "same"],
      roleId: "agent",
    })

    expect(result.success).toEqual(["a", "same"])
    expect(result.fail.map(({ id }) => id)).toEqual(["self", "higher", "none"])
    expect(result.fail.every(({ reason }) => reason.length > 0)).toBe(true)
    expect(adapter.updateUser).toHaveBeenCalledTimes(1)
    expect(adapter.updateUser).toHaveBeenCalledWith("user-1", {
      roleId: "agent",
    })
  })

  test("une panne devient une raison générique, les autres continuent", async () => {
    read.findById.mockImplementation(async (id) =>
      rowOf(powerful, { id: String(id) })
    )
    adapter.updateUser
      .mockRejectedValueOnce(new Error("base injoignable"))
      .mockResolvedValueOnce({})
    vi.spyOn(console, "error").mockImplementation(() => {})

    const result = await EmployeesServicesImpl.changeRoleMany({
      ids: ["a", "b"],
      roleId: "agent",
    })

    expect(result).toEqual({
      success: ["b"],
      fail: [{ id: "a", reason: "L'attribution du grade a échoué." }],
    })
  })
})

describe("setZonesMany", () => {
  test("exige employee:update : sans lui, rien n'est lu ni écrit", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("employee:update")
    )
    await expect(
      EmployeesServicesImpl.setZonesMany({ ids: ["a"], zoneIds: ["zone-nord"] })
    ).rejects.toThrow(ForbiddenError)
    expect(accounts.requirePermission).toHaveBeenCalledWith("employee:update")
    expect(zones.getById).not.toHaveBeenCalled()
    expect(read.findById).not.toHaveBeenCalled()
    expect(write.update).not.toHaveBeenCalled()
  })

  test("ValidationError : sélection vide, ou sans `zoneIds` (ne rien envoyer n'est pas retirer), ou trop de zones", async () => {
    for (const dto of [
      { ids: [], zoneIds: ["zone-nord"] },
      { ids: ["a"] },
      {
        ids: ["a"],
        zoneIds: Array.from({ length: 21 }, (_, i) => `zone-${i}`),
      },
    ]) {
      await expect(
        EmployeesServicesImpl.setZonesMany(dto as never)
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(write.update).not.toHaveBeenCalled()
  })

  test("les zones sont vérifiées une fois : une zone inconnue (BadRequest) refuse toute la demande, rien n'est lu", async () => {
    zones.getById.mockRejectedValue(new NotFound("Zone introuvable."))
    await expect(
      EmployeesServicesImpl.setZonesMany({
        ids: ["a", "b"],
        zoneIds: ["ghost"],
      })
    ).rejects.toBeInstanceOf(BadRequest)
    expect(read.findById).not.toHaveBeenCalled()
    expect(write.update).not.toHaveBeenCalled()
  })

  test("les zones remplacent l'affectation de chacun, un par un, doublons retirés ; chaque zone n'est vérifiée qu'une fois", async () => {
    const result = await EmployeesServicesImpl.setZonesMany({
      ids: ["a", "b", "a"],
      zoneIds: ["zone-sud", "zone-sud", "zone-nord"],
    })

    expect(result).toEqual({ success: ["a", "b"], fail: [] })
    expect(zones.getById).toHaveBeenCalledTimes(2)
    expect(write.update).toHaveBeenCalledTimes(2)
    // `read.findById` rend la fiche « employee-id » : l'écriture vise sa fiche.
    expect(write.update).toHaveBeenNthCalledWith(
      1,
      "employee-id",
      {},
      undefined,
      ["zone-sud", "zone-nord"]
    )
  })

  test("une liste vide retire l'affectation, sans vérifier aucune zone", async () => {
    const result = await EmployeesServicesImpl.setZonesMany({
      ids: ["a"],
      zoneIds: [],
    })
    expect(result.success).toEqual(["a"])
    expect(zones.getById).not.toHaveBeenCalled()
    expect(write.update).toHaveBeenCalledWith("employee-id", {}, undefined, [])
  })

  test("un par un : un rang supérieur ou une fiche introuvable devient une raison, sans empêcher les autres ; la sienne est permise", async () => {
    const rows: Record<string, EmployeeRow | null> = {
      a: rowOf(agent, { id: "a" }),
      higher: rowOf(admin, { id: "higher" }),
      none: null,
      self: {
        ...rowOf(agent, { id: "self" }),
        account: accountOf(agent, "actor-id"),
      },
    }
    read.findById.mockImplementation(async (id) => rows[id] ?? null)

    const result = await EmployeesServicesImpl.setZonesMany({
      ids: ["a", "higher", "none", "self"],
      zoneIds: ["zone-nord"],
    })

    expect(result.success).toEqual(["a", "self"])
    expect(result.fail.map(({ id }) => id)).toEqual(["higher", "none"])
    expect(result.fail.every(({ reason }) => reason.length > 0)).toBe(true)
    expect(write.update).toHaveBeenCalledTimes(2)
    expect(write.update.mock.calls.map(([id]) => id)).toEqual(["a", "self"])
  })

  test("une panne devient une raison générique, les autres continuent", async () => {
    read.findById.mockImplementation(async (id) =>
      rowOf(agent, { id: String(id) })
    )
    write.update
      .mockRejectedValueOnce(new Error("base injoignable"))
      .mockResolvedValueOnce(undefined)
    vi.spyOn(console, "error").mockImplementation(() => {})

    const result = await EmployeesServicesImpl.setZonesMany({
      ids: ["a", "b"],
      zoneIds: ["zone-nord"],
    })

    expect(result).toEqual({
      success: ["b"],
      fail: [{ id: "a", reason: "La modification de l'affectation a échoué." }],
    })
  })
})

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

describe("suspension", () => {
  const reason = "Absences répétées"
  const endedAt = () => new Date(Date.now() + 3 * DAY)

  // Une fiche par id, avec son propre compte : `user-<id>`, éventuellement déjà suspendu.
  const rowFor = (
    id: string,
    role: Role | null = agent,
    suspended = false
  ): EmployeeRow => ({
    employee: { ...employee, id },
    photoKey: null,
    account: accountOf(role, `user-${id}`, suspended),
  })
  const serve = (rows: Record<string, EmployeeRow>) =>
    read.findById.mockImplementation(async (id) => rows[id] ?? null)

  beforeEach(() => {
    write.createSuspension.mockImplementation(async (data) => ({
      id: "suspension-id",
      createdAt: new Date(),
      updatedAt: new Date(),
      ...data,
      endedAt: data.endedAt ?? null,
    }))
  })

  describe("suspend", () => {
    test("exige account:suspend : sans lui, rien n'est lu ni bloqué", async () => {
      accounts.requirePermission.mockRejectedValue(
        new ForbiddenError("account:suspend")
      )
      await expect(
        EmployeesServicesImpl.suspend("employee-id", {
          reason,
          endedAt: endedAt(),
        })
      ).rejects.toThrow(ForbiddenError)
      expect(accounts.requirePermission).toHaveBeenCalledWith("account:suspend")
      expect(read.findById).not.toHaveBeenCalled()
      expect(adapter.updateUser).not.toHaveBeenCalled()
      expect(write.createSuspension).not.toHaveBeenCalled()
    })

    test("ValidationError : motif vide ou trop long, fin absente, invalide ou passée, début invalide ou futur ; rien n'est inscrit", async () => {
      for (const dto of [
        { reason: "  ", endedAt: endedAt() },
        { reason: "x".repeat(501), endedAt: endedAt() },
        { reason },
        { reason, endedAt: "demain" },
        { reason, endedAt: new Date(Date.now() - HOUR) },
        { reason, endedAt: endedAt(), startedAt: "hier" },
        { reason, endedAt: endedAt(), startedAt: new Date(Date.now() + HOUR) },
        {},
      ]) {
        await expect(
          EmployeesServicesImpl.suspend("employee-id", dto as never)
        ).rejects.toBeInstanceOf(ValidationError)
      }
      expect(adapter.updateUser).not.toHaveBeenCalled()
      expect(write.createSuspension).not.toHaveBeenCalled()
    })

    test("inscrit la suspension, ferme les sessions du compte, ne touche pas au compte et rend l'employé", async () => {
      const end = endedAt()
      const before = Date.now()
      const result = await EmployeesServicesImpl.suspend("employee-id", {
        reason: `  ${reason} `,
        endedAt: end,
      })

      expect(result.id).toBe("employee-id")
      expect(write.createSuspension).toHaveBeenCalledTimes(1)
      const [created] = write.createSuspension.mock.calls[0]
      expect(created).toMatchObject({
        employeeId: "employee-id",
        reason,
        endedAt: end,
      })
      // Sans début, elle débute à l'instant de l'appel : c'est le service qui la date.
      expect(created.startedAt?.getTime()).toBeGreaterThanOrEqual(before)
      expect(created.startedAt?.getTime()).toBeLessThanOrEqual(Date.now())
      expect(adapter.deleteUserSessions).toHaveBeenCalledWith("user-1")
      // L'historique est le blocage : le compte (Better Auth) n'est pas modifié.
      expect(adapter.updateUser).not.toHaveBeenCalled()
      // La suspension d'abord (c'est elle qui coupe l'accès), puis le nettoyage des sessions.
      expect(write.createSuspension.mock.invocationCallOrder[0]).toBeLessThan(
        adapter.deleteUserSessions.mock.invocationCallOrder[0]
      )
    })

    test("durée indéterminée (fin null) : la suspension n'a pas de fin", async () => {
      await EmployeesServicesImpl.suspend("employee-id", {
        reason,
        endedAt: null,
      })
      expect(write.createSuspension).toHaveBeenCalledWith(
        expect.objectContaining({ employeeId: "employee-id", endedAt: null })
      )
      expect(adapter.deleteUserSessions).toHaveBeenCalledWith("user-1")
      expect(adapter.updateUser).not.toHaveBeenCalled()
    })

    test("un début passé date la suspension de ce jour-là", async () => {
      const start = new Date(Date.now() - 2 * DAY)
      await EmployeesServicesImpl.suspend("employee-id", {
        reason,
        startedAt: start,
        endedAt: endedAt(),
      })
      expect(write.createSuspension).toHaveBeenCalledWith(
        expect.objectContaining({ startedAt: start })
      )

      // Écrit en texte ISO (corps JSON), le début se relit en date.
      await EmployeesServicesImpl.suspend("employee-id", {
        reason,
        startedAt: start.toISOString(),
        endedAt: null,
      })
      expect(write.createSuspension).toHaveBeenLastCalledWith(
        expect.objectContaining({ startedAt: start, endedAt: null })
      )
    })

    test("accepte la fin écrite en texte ISO (corps JSON)", async () => {
      const end = endedAt()
      await EmployeesServicesImpl.suspend("employee-id", {
        reason,
        endedAt: end.toISOString(),
      })
      expect(write.createSuspension).toHaveBeenCalledWith(
        expect.objectContaining({ endedAt: end })
      )
    })

    test("l'Admin suspend un membre de rang inférieur ; le Patron suspend un Employé (rôle par défaut)", async () => {
      actAs(admin)
      read.findById.mockResolvedValue(rowOf(manager))
      await EmployeesServicesImpl.suspend("employee-id", {
        reason,
        endedAt: endedAt(),
      })
      expect(write.createSuspension).toHaveBeenCalledTimes(1)

      actAs(patron)
      read.findById.mockResolvedValue(rowOf(employe))
      await EmployeesServicesImpl.suspend("employee-id", {
        reason,
        endedAt: endedAt(),
      })
      expect(write.createSuspension).toHaveBeenCalledTimes(2)
    })

    test("une suspension échue ou levée n'est plus en cours (`suspended` faux) : on peut suspendre de nouveau", async () => {
      read.findById.mockResolvedValue(rowFor("employee-id", agent, false))
      await EmployeesServicesImpl.suspend("employee-id", {
        reason,
        endedAt: endedAt(),
      })
      expect(write.createSuspension).toHaveBeenCalledTimes(1)
    })

    test.each([
      [
        "fiche introuvable",
        () => read.findById.mockResolvedValue(null),
        NotFound,
        "Employé introuvable.",
      ],
      [
        "fiche sans compte",
        () =>
          read.findById.mockResolvedValue({
            employee,
            photoKey: null,
            account: null,
          }),
        Conflict,
        "Cet employé n'a pas de compte de connexion.",
      ],
      [
        "sa propre fiche",
        () => {
          actAs(manager, "user-1")
          read.findById.mockResolvedValue(rowOf(manager))
        },
        Conflict,
        "Vous ne pouvez pas vous suspendre vous-même.",
      ],
      [
        "rang supérieur ou égal au sien",
        () => read.findById.mockResolvedValue(rowOf(manager)),
        Forbidden,
        "Vous ne gérez que les membres de rang inférieur au vôtre.",
      ],
      [
        "déjà suspendu (une suspension en cours, avec ou sans fin)",
        () =>
          read.findById.mockResolvedValue({
            employee,
            photoKey: null,
            account: accountOf(agent, "user-1", true),
          }),
        Conflict,
        "Cet employé est déjà suspendu.",
      ],
    ])("refuse : %s", async (_, arrange, error, message) => {
      arrange()
      await expect(
        EmployeesServicesImpl.suspend("employee-id", {
          reason,
          endedAt: endedAt(),
        })
      ).rejects.toMatchObject({ message })
      await expect(
        EmployeesServicesImpl.suspend("employee-id", {
          reason,
          endedAt: endedAt(),
        })
      ).rejects.toBeInstanceOf(error)
      expect(adapter.updateUser).not.toHaveBeenCalled()
      expect(adapter.deleteUserSessions).not.toHaveBeenCalled()
      expect(write.createSuspension).not.toHaveBeenCalled()
    })

    test("si l'inscription échoue, l'erreur remonte et aucune session n'est fermée", async () => {
      write.createSuspension.mockRejectedValue(new Error("base"))
      await expect(
        EmployeesServicesImpl.suspend("employee-id", {
          reason,
          endedAt: endedAt(),
        })
      ).rejects.toThrow("base")
      expect(adapter.deleteUserSessions).not.toHaveBeenCalled()
    })

    test("si la fermeture des sessions échoue, la suspension reste posée et l'appel réussit (erreur journalisée)", async () => {
      const log = vi.spyOn(console, "error").mockImplementation(() => {})
      adapter.deleteUserSessions.mockRejectedValue(new Error("Better Auth"))
      const result = await EmployeesServicesImpl.suspend("employee-id", {
        reason,
        endedAt: endedAt(),
      })
      expect(result.id).toBe("employee-id")
      expect(write.createSuspension).toHaveBeenCalledTimes(1)
      expect(log).toHaveBeenCalled()
      log.mockRestore()
    })
  })

  describe("suspendMany", () => {
    test("exige account:suspend : sans lui, rien n'est lu ni bloqué", async () => {
      accounts.requirePermission.mockRejectedValue(
        new ForbiddenError("account:suspend")
      )
      await expect(
        EmployeesServicesImpl.suspendMany({
          ids: ["a"],
          reason,
          endedAt: endedAt(),
        })
      ).rejects.toThrow(ForbiddenError)
      expect(read.findById).not.toHaveBeenCalled()
      expect(adapter.updateUser).not.toHaveBeenCalled()
    })

    test("ValidationError : sélection vide ou trop grande, motif ou fin invalides", async () => {
      for (const dto of [
        { ids: [], reason, endedAt: endedAt() },
        {
          ids: Array.from({ length: 101 }, (_, i) => `e${i}`),
          reason,
          endedAt: endedAt(),
        },
        { ids: ["a"], reason: " ", endedAt: endedAt() },
        { ids: ["a"], reason, endedAt: new Date(Date.now() - HOUR) },
        { ids: ["a"], reason },
      ]) {
        await expect(
          EmployeesServicesImpl.suspendMany(dto as never)
        ).rejects.toBeInstanceOf(ValidationError)
      }
      expect(adapter.updateUser).not.toHaveBeenCalled()
    })

    test("suspend chaque employé avec le même motif et la même fin, et rend les ids dans l'ordre demandé", async () => {
      serve({ a: rowFor("a"), b: rowFor("b"), c: rowFor("c") })
      const end = endedAt()
      const result = await EmployeesServicesImpl.suspendMany({
        ids: ["c", "a", "b", "a"],
        reason,
        endedAt: end,
      })

      expect(result).toEqual({ success: ["c", "a", "b"], fail: [] })
      expect(
        write.createSuspension.mock.calls.map(([data]) => data.employeeId)
      ).toEqual(["c", "a", "b"])
      expect(
        write.createSuspension.mock.calls.every(
          ([data]) =>
            data.reason === reason && data.endedAt?.getTime() === end.getTime()
        )
      ).toBe(true)
      expect(adapter.deleteUserSessions.mock.calls).toEqual([
        ["user-c"],
        ["user-a"],
        ["user-b"],
      ])
      expect(adapter.updateUser).not.toHaveBeenCalled()
    })

    test("un même début et une durée indéterminée valent pour toute la sélection", async () => {
      serve({ a: rowFor("a"), b: rowFor("b") })
      const start = new Date(Date.now() - DAY)
      const result = await EmployeesServicesImpl.suspendMany({
        ids: ["a", "b"],
        reason,
        startedAt: start,
        endedAt: null,
      })

      expect(result).toEqual({ success: ["a", "b"], fail: [] })
      expect(write.createSuspension.mock.calls.map(([data]) => data)).toEqual([
        { employeeId: "a", reason, startedAt: start, endedAt: null },
        { employeeId: "b", reason, startedAt: start, endedAt: null },
      ])
    })

    test("un employé refusé ne bloque pas les autres : sa raison est dans `fail`", async () => {
      actAs(manager, "actor-id")
      serve({
        a: rowFor("a"),
        b: rowFor("b", manager),
        me: {
          employee: { ...employee, id: "me" },
          photoKey: null,
          account: accountOf(agent, "actor-id"),
        },
        d: rowFor("d", agent, true),
        e: rowFor("e"),
      })

      const result = await EmployeesServicesImpl.suspendMany({
        ids: ["a", "b", "inconnu", "me", "d", "e"],
        reason,
        endedAt: endedAt(),
      })

      expect(result.success).toEqual(["a", "e"])
      expect(result.fail).toEqual([
        {
          id: "b",
          reason: "Vous ne gérez que les membres de rang inférieur au vôtre.",
        },
        { id: "inconnu", reason: "Employé introuvable." },
        { id: "me", reason: "Vous ne pouvez pas vous suspendre vous-même." },
        { id: "d", reason: "Cet employé est déjà suspendu." },
      ])
      expect(
        write.createSuspension.mock.calls.map(([data]) => data.employeeId)
      ).toEqual(["a", "e"])
      expect(adapter.deleteUserSessions.mock.calls.map(([id]) => id)).toEqual([
        "user-a",
        "user-e",
      ])
    })

    test("une panne sur un employé : raison générique (aucun détail technique), les autres continuent", async () => {
      const log = vi.spyOn(console, "error").mockImplementation(() => {})
      serve({ a: rowFor("a"), b: rowFor("b") })
      write.createSuspension.mockRejectedValueOnce(new Error("base"))

      const result = await EmployeesServicesImpl.suspendMany({
        ids: ["a", "b"],
        reason,
        endedAt: endedAt(),
      })

      expect(result.success).toEqual(["b"])
      expect(result.fail).toEqual([
        { id: "a", reason: "La suspension a échoué." },
      ])
      expect(log).toHaveBeenCalled()
      log.mockRestore()
    })
  })

  describe("lift", () => {
    const suspendedRow = (role: Role | null = agent): EmployeeRow => ({
      employee,
      photoKey: null,
      account: accountOf(role, "user-1", true),
    })

    test("exige account:unsuspend : sans lui, rien n'est lu ni levé", async () => {
      accounts.requirePermission.mockRejectedValue(
        new ForbiddenError("account:unsuspend")
      )
      await expect(EmployeesServicesImpl.lift("employee-id")).rejects.toThrow(
        ForbiddenError
      )
      expect(accounts.requirePermission).toHaveBeenCalledWith(
        "account:unsuspend"
      )
      expect(read.findById).not.toHaveBeenCalled()
      expect(write.endSuspensions).not.toHaveBeenCalled()
    })

    test("ramène la fin de la suspension en cours à maintenant : le compte rouvre, sans être modifié", async () => {
      read.findById.mockResolvedValue(suspendedRow())
      const before = Date.now()
      const result = await EmployeesServicesImpl.lift("employee-id")

      expect(result.id).toBe("employee-id")
      expect(write.endSuspensions).toHaveBeenCalledTimes(1)
      const [employeeId, at] = write.endSuspensions.mock.calls[0]
      expect(employeeId).toBe("employee-id")
      expect(at.getTime()).toBeGreaterThanOrEqual(before)
      expect(at.getTime()).toBeLessThanOrEqual(Date.now())
      // L'historique est le blocage : rien à défaire sur le compte (Better Auth).
      expect(adapter.updateUser).not.toHaveBeenCalled()
    })

    test.each([
      [
        "fiche introuvable",
        () => read.findById.mockResolvedValue(null),
        NotFound,
        "Employé introuvable.",
      ],
      [
        "fiche sans compte",
        () =>
          read.findById.mockResolvedValue({
            employee,
            photoKey: null,
            account: null,
          }),
        Conflict,
        "Cet employé n'a pas de compte de connexion.",
      ],
      [
        "rang supérieur ou égal au sien",
        () => read.findById.mockResolvedValue(suspendedRow(manager)),
        Forbidden,
        "Vous ne gérez que les membres de rang inférieur au vôtre.",
      ],
      [
        "pas suspendu (aucune suspension en cours : jamais suspendu, échue ou déjà levée)",
        () => read.findById.mockResolvedValue(rowOf(agent)),
        Conflict,
        "Cet employé n'est pas suspendu.",
      ],
    ])("refuse : %s", async (_, arrange, error, message) => {
      arrange()
      await expect(
        EmployeesServicesImpl.lift("employee-id")
      ).rejects.toMatchObject({ message })
      await expect(
        EmployeesServicesImpl.lift("employee-id")
      ).rejects.toBeInstanceOf(error)
      expect(write.endSuspensions).not.toHaveBeenCalled()
    })

    test("si l'historique n'est pas mis à jour, l'erreur remonte ; rejouée, la levée va au bout", async () => {
      read.findById.mockResolvedValue(suspendedRow())
      write.endSuspensions.mockRejectedValueOnce(new Error("base"))
      await expect(EmployeesServicesImpl.lift("employee-id")).rejects.toThrow(
        "base"
      )

      await EmployeesServicesImpl.lift("employee-id")
      expect(write.endSuspensions).toHaveBeenCalledTimes(2)
    })
  })

  describe("liftMany", () => {
    test("exige account:unsuspend : sans lui, rien n'est lu ni levé", async () => {
      accounts.requirePermission.mockRejectedValue(
        new ForbiddenError("account:unsuspend")
      )
      await expect(
        EmployeesServicesImpl.liftMany({ ids: ["a"] })
      ).rejects.toThrow(ForbiddenError)
      expect(read.findById).not.toHaveBeenCalled()
      expect(write.endSuspensions).not.toHaveBeenCalled()
    })

    test("ValidationError : sélection vide ou trop grande", async () => {
      for (const dto of [
        { ids: [] },
        { ids: Array.from({ length: 101 }, (_, i) => `e${i}`) },
        {},
      ]) {
        await expect(
          EmployeesServicesImpl.liftMany(dto as never)
        ).rejects.toBeInstanceOf(ValidationError)
      }
      expect(write.endSuspensions).not.toHaveBeenCalled()
    })

    test("lève chaque suspension, un par un dans l'ordre demandé (doublons retirés), sans toucher aux comptes", async () => {
      serve({
        a: rowFor("a", agent, true),
        b: rowFor("b", agent, true),
        c: rowFor("c", agent, true),
      })
      const before = Date.now()
      const result = await EmployeesServicesImpl.liftMany({
        ids: ["c", "a", "b", "a"],
      })

      expect(result).toEqual({ success: ["c", "a", "b"], fail: [] })
      expect(write.endSuspensions.mock.calls.map(([id]) => id)).toEqual([
        "c",
        "a",
        "b",
      ])
      for (const [, at] of write.endSuspensions.mock.calls) {
        expect(at.getTime()).toBeGreaterThanOrEqual(before)
        expect(at.getTime()).toBeLessThanOrEqual(Date.now())
      }
      expect(adapter.updateUser).not.toHaveBeenCalled()
    })

    test("un employé refusé ne bloque pas les autres : sa raison est dans `fail`", async () => {
      serve({
        a: rowFor("a", agent, true),
        b: rowFor("b", manager, true),
        c: rowFor("c", agent, false),
        d: {
          employee: { ...employee, id: "d" },
          photoKey: null,
          account: null,
        },
        e: rowFor("e", agent, true),
      })

      const result = await EmployeesServicesImpl.liftMany({
        ids: ["a", "b", "c", "inconnu", "d", "e"],
      })

      expect(result.success).toEqual(["a", "e"])
      expect(result.fail).toEqual([
        {
          id: "b",
          reason: "Vous ne gérez que les membres de rang inférieur au vôtre.",
        },
        { id: "c", reason: "Cet employé n'est pas suspendu." },
        { id: "inconnu", reason: "Employé introuvable." },
        { id: "d", reason: "Cet employé n'a pas de compte de connexion." },
      ])
      expect(write.endSuspensions.mock.calls.map(([id]) => id)).toEqual([
        "a",
        "e",
      ])
    })

    test("une panne sur un employé : raison générique (aucun détail technique), les autres continuent", async () => {
      const log = vi.spyOn(console, "error").mockImplementation(() => {})
      serve({ a: rowFor("a", agent, true), b: rowFor("b", agent, true) })
      write.endSuspensions.mockRejectedValueOnce(new Error("base"))

      const result = await EmployeesServicesImpl.liftMany({ ids: ["a", "b"] })

      expect(result.success).toEqual(["b"])
      expect(result.fail).toEqual([
        { id: "a", reason: "La levée de la suspension a échoué." },
      ])
      expect(log).toHaveBeenCalled()
      log.mockRestore()
    })
  })

  describe("suspensions (historique)", () => {
    const suspensionRow = (
      id: string,
      startedAt: string,
      endedAt: string | null
    ): EmployeeSuspensionsSqlInfer => ({
      id,
      employeeId: "employee-id",
      reason: `Motif ${id}`,
      startedAt: new Date(startedAt),
      endedAt: endedAt === null ? null : new Date(endedAt),
      createdAt: new Date(startedAt),
      updatedAt: new Date(startedAt),
    })

    test("exige employee:read", async () => {
      accounts.requirePermission.mockRejectedValue(
        new ForbiddenError("employee:read")
      )
      await expect(
        EmployeesServicesImpl.suspensions("employee-id")
      ).rejects.toThrow(ForbiddenError)
      expect(accounts.requirePermission).toHaveBeenCalledWith("employee:read")
      expect(read.findSuspensionsByEmployeeId).not.toHaveBeenCalled()
    })

    test("NotFound si la fiche n'existe pas", async () => {
      read.findById.mockResolvedValue(null)
      await expect(
        EmployeesServicesImpl.suspensions("employee-id")
      ).rejects.toBeInstanceOf(NotFound)
      expect(read.findSuspensionsByEmployeeId).not.toHaveBeenCalled()
    })

    test("rend l'historique dans l'ordre du repository, `active` pour celles sans fin ou dont la fin n'est pas atteinte", async () => {
      const future = new Date(Date.now() + DAY).toISOString()
      read.findSuspensionsByEmployeeId.mockResolvedValue([
        suspensionRow("s4", new Date(Date.now() - HOUR).toISOString(), null),
        suspensionRow("s3", new Date(Date.now() - HOUR).toISOString(), future),
        suspensionRow("s2", "2026-09-01T10:00:00Z", "2026-09-03T10:00:00Z"),
        suspensionRow("s1", "2026-08-01T10:00:00Z", "2026-08-02T10:00:00Z"),
      ])

      const result = await EmployeesServicesImpl.suspensions("employee-id")

      expect(read.findSuspensionsByEmployeeId).toHaveBeenCalledWith(
        "employee-id"
      )
      expect(result.map(({ id, active }) => [id, active])).toEqual([
        ["s4", true],
        ["s3", true],
        ["s2", false],
        ["s1", false],
      ])
      expect(result[0].endedAt).toBeNull()
      expect(result[2]).toMatchObject({
        employeeId: "employee-id",
        reason: "Motif s2",
        startedAt: new Date("2026-09-01T10:00:00Z"),
        endedAt: new Date("2026-09-03T10:00:00Z"),
      })
    })

    test("un employé jamais suspendu : historique vide", async () => {
      read.findSuspensionsByEmployeeId.mockResolvedValue([])
      expect(await EmployeesServicesImpl.suspensions("employee-id")).toEqual([])
    })
  })
})

// Le journal d'audit (`decisions/historique-des-actions.md`) : une action d'un administrateur sur le compte d'un autre écrit une ligne
// par compte touché, après l'écriture. L'acteur en est l'auteur, le compte la cible, nommée par sa fiche (« Prénom Nom », figé) ; les
// actions groupées écrivent leurs lignes en un lot. Un refus ou un échec n'écrit rien.
describe("journal d'audit (comptes)", () => {
  const ACTOR = "actor-employee-id"
  const entry = (
    action: string,
    userId = "user-1",
    label: string | null = "Dominic Weston"
  ) => ({
    authorId: ACTOR,
    action,
    targetId: userId,
    targetLabel: label,
  })
  // Une fiche par id, avec son propre compte : `user-<id>`, et son nom.
  const rowFor = (id: string, role: Role | null = agent): EmployeeRow => ({
    employee: { ...employee, id, firstName: `Prénom ${id}`, lastName: "Test" },
    photoKey: null,
    account: accountOf(role, `user-${id}`),
  })
  const serve = (rows: Record<string, EmployeeRow>) =>
    read.findById.mockImplementation(async (id) => rows[id] ?? null)

  describe("changePassword", () => {
    test("écrit account.password-changed : le mot de passe est temporaire, jamais écrit", async () => {
      const { temporaryPassword } =
        await EmployeesServicesImpl.changePassword("employee-id")
      expect(audit.record).toHaveBeenCalledTimes(1)
      expect(audit.record).toHaveBeenCalledWith({
        ...entry("account.password-changed"),
        data: { context: { temporary: true } },
      })
      expect(JSON.stringify(audit.record.mock.calls)).not.toContain(
        temporaryPassword
      )
      expect(adapter.updatePassword.mock.invocationCallOrder[0]).toBeLessThan(
        audit.record.mock.invocationCallOrder[0]
      )
    })

    test("un refus (rang supérieur, son propre compte) n'écrit rien", async () => {
      read.findById.mockResolvedValue(rowOf(manager))
      await expect(
        EmployeesServicesImpl.changePassword("employee-id")
      ).rejects.toBeInstanceOf(Forbidden)
      actAs(manager, "user-1")
      await expect(
        EmployeesServicesImpl.changePassword("employee-id")
      ).rejects.toBeInstanceOf(Conflict)
      expect(audit.record).not.toHaveBeenCalled()
    })
  })

  describe("revokeSessions", () => {
    test("écrit account.sessions-revoked, une fois les sessions fermées", async () => {
      await EmployeesServicesImpl.revokeSessions("employee-id")
      expect(audit.recordMany).toHaveBeenCalledTimes(1)
      expect(audit.recordMany).toHaveBeenCalledWith([
        entry("account.sessions-revoked"),
      ])
      expect(
        adapter.deleteUserSessions.mock.invocationCallOrder[0]
      ).toBeLessThan(audit.recordMany.mock.invocationCallOrder[0])
    })

    test("un refus n'écrit rien", async () => {
      read.findById.mockResolvedValue(rowOf(manager))
      await expect(
        EmployeesServicesImpl.revokeSessions("employee-id")
      ).rejects.toBeInstanceOf(Forbidden)
      expect(audit.recordMany).not.toHaveBeenCalled()
    })
  })

  describe("revokeSessionsMany", () => {
    test("une ligne par compte réellement déconnecté, en un lot, dans l'ordre traité ; les refus n'en ont pas", async () => {
      serve({
        a: rowFor("a"),
        b: rowFor("b"),
        higher: rowFor("higher", manager),
      })
      const result = await EmployeesServicesImpl.revokeSessionsMany({
        ids: ["b", "higher", "a", "inconnu"],
      })
      expect(result.success).toEqual(["b", "a"])
      expect(audit.recordMany).toHaveBeenCalledTimes(1)
      expect(audit.recordMany).toHaveBeenCalledWith([
        entry("account.sessions-revoked", "user-b", "Prénom b Test"),
        entry("account.sessions-revoked", "user-a", "Prénom a Test"),
      ])
    })
  })

  describe("revokeAllSessions", () => {
    test("une ligne par compte déconnecté, nommé par sa fiche (sans fiche : sans libellé), jamais la sienne", async () => {
      actAs(manager, "actor-id")
      read.findSignedInAccounts.mockResolvedValue([
        {
          userId: "actor-id",
          role: { level: 3, kind: "custom" },
          employee: null,
        },
        {
          userId: "agent-1",
          role: { level: 5, kind: "custom" },
          employee: { id: "e1", firstName: "Marc", lastName: "Dupont" },
        },
        { userId: "no-fiche", role: null, employee: null },
        {
          userId: "patron-1",
          role: { level: 2, kind: "default" },
          employee: { id: "e2", firstName: "Eva", lastName: "Stone" },
        },
      ])
      const result = await EmployeesServicesImpl.revokeAllSessions()
      expect(result).toEqual({ count: 2 })
      expect(audit.recordMany).toHaveBeenCalledTimes(1)
      expect(audit.recordMany).toHaveBeenCalledWith([
        entry("account.sessions-revoked", "agent-1", "Marc Dupont"),
        entry("account.sessions-revoked", "no-fiche", null),
      ])
    })

    test("personne de connecté : aucune ligne", async () => {
      read.findSignedInAccounts.mockResolvedValue([])
      await EmployeesServicesImpl.revokeAllSessions()
      expect(audit.recordMany).toHaveBeenCalledWith([])
    })
  })

  describe("delete", () => {
    test("écrit account.deleted : le nom de la fiche est figé, l'acteur est l'auteur", async () => {
      await EmployeesServicesImpl.delete("employee-id")
      expect(audit.recordMany).toHaveBeenCalledTimes(1)
      expect(audit.recordMany).toHaveBeenCalledWith([entry("account.deleted")])
      expect(adapter.deleteUser.mock.invocationCallOrder[0]).toBeLessThan(
        audit.recordMany.mock.invocationCallOrder[0]
      )
    })

    test("l'archivage de la fiche échoue après la suppression du compte : la ligne est quand même écrite", async () => {
      write.archive.mockRejectedValue(new Error("base indisponible"))
      await expect(EmployeesServicesImpl.delete("employee-id")).rejects.toThrow(
        "base indisponible"
      )
      expect(audit.recordMany).toHaveBeenCalledWith([entry("account.deleted")])
    })

    test("une fiche sans compte n'écrit aucune ligne de compte : son archivage est `employee.deleted` (voir « journal d'audit (fiches) »)", async () => {
      read.findById.mockResolvedValue({
        employee,
        photoKey: null,
        account: null,
      })
      await EmployeesServicesImpl.delete("employee-id")
      expect(adapter.deleteUser).not.toHaveBeenCalled()
      const events = audit.recordMany.mock.calls[0][0]
      expect(events.map((event) => event.action)).toEqual(["employee.deleted"])
    })

    test("un refus (rang supérieur) n'écrit rien", async () => {
      read.findById.mockResolvedValue(rowOf(manager))
      await expect(
        EmployeesServicesImpl.delete("employee-id")
      ).rejects.toBeInstanceOf(Forbidden)
      expect(adapter.deleteUser).not.toHaveBeenCalled()
      expect(audit.recordMany).toHaveBeenCalledWith([])
    })
  })

  describe("deleteMany", () => {
    test("une ligne par compte réellement supprimé, en un lot, dans l'ordre traité ; les refus n'en ont pas", async () => {
      serve({
        a: rowFor("a"),
        c: rowFor("c"),
        higher: rowFor("higher", manager),
      })
      const result = await EmployeesServicesImpl.deleteMany({
        ids: ["c", "higher", "a", "inconnu"],
      })
      expect(result.success).toEqual(["c", "a"])
      expect(audit.recordMany).toHaveBeenCalledTimes(1)
      expect(audit.recordMany).toHaveBeenCalledWith([
        entry("account.deleted", "user-c", "Prénom c Test"),
        entry("account.deleted", "user-a", "Prénom a Test"),
      ])
    })
  })

  test("sans permission, rien n'est lu ni écrit", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("account:delete")
    )
    await expect(
      EmployeesServicesImpl.deleteMany({ ids: ["a"] })
    ).rejects.toThrow(ForbiddenError)
    await expect(EmployeesServicesImpl.revokeAllSessions()).rejects.toThrow(
      ForbiddenError
    )
    expect(audit.record).not.toHaveBeenCalled()
    expect(audit.recordMany).not.toHaveBeenCalled()
  })
})

// Le journal d'audit de la **fiche** (catégorie « équipe », ressource `employee`) : l'avant est relu avant l'écriture, l'après après ;
// une ligne n'est écrite que si quelque chose a changé. Le grade, l'affectation, les secteurs et la photo sont des champs de la fiche.
// Jamais d'adresse e-mail ni de mot de passe dans le journal.
describe("journal d'audit (fiches)", () => {
  const ACTOR = "actor-employee-id"

  // Une fiche qui change : l'état relu par `findById`, `findSectors` et `findZones`, que les écritures simulées mutent.
  const world = {
    row: rowOf(),
    sectors: ["San Andreas"],
    zones: [NORD],
  }
  beforeEach(() => {
    world.row = rowOf()
    world.sectors = ["San Andreas"]
    world.zones = [NORD]
    read.findById.mockImplementation(async () => world.row)
    read.findSectors.mockImplementation(async () => world.sectors)
    read.findZones.mockImplementation(async () => world.zones)
    medias.getById.mockImplementation(async (id) => {
      if (id === "media-old") {
        return {
          id,
          key: "photos/old.png",
          originalName: "ancienne.png",
        } as never
      }
      if (id === "media-new") {
        return {
          id,
          key: "photos/new.png",
          mimetype: "image/png",
          originalName: "portrait.png",
        } as never
      }
      throw new NotFound("Fichier introuvable.")
    })
  })

  const recorded = () => audit.record.mock.calls[0][0]

  describe("create", () => {
    test("écrit employee.created : la saisie de la fiche, le grade figé ; ni e-mail ni mot de passe", async () => {
      const { temporaryPassword } =
        await EmployeesServicesImpl.create(validCreate)

      expect(audit.record).toHaveBeenCalledTimes(1)
      expect(recorded()).toEqual({
        authorId: ACTOR,
        action: "employee.created",
        targetId: "employee-id",
        targetLabel: "Dominic Weston",
        searchTerms: ["555-1728"],
        data: {
          input: {
            firstName: "Dominic",
            lastName: "Weston",
            gender: "male",
            birthDate: "1994-04-12",
            phone: "555-1728",
            iban: "068NOF",
            sectors: [{ id: "San Andreas", name: "San Andreas" }],
            zoneIds: [{ id: "zone-nord", name: "Nord" }],
            roleId: { id: "agent", label: "Agent immobilier" },
          },
        },
      })
      const written = JSON.stringify(audit.record.mock.calls)
      expect(written).not.toContain("dynasty8.us")
      expect(written).not.toContain(temporaryPassword as string)
    })

    test("un refus (grade supérieur) n'écrit rien", async () => {
      await expect(
        EmployeesServicesImpl.create({ ...validCreate, roleId: "admin" })
      ).rejects.toBeInstanceOf(Forbidden)
      expect(audit.record).not.toHaveBeenCalled()
    })

    describe("fiche reprise de la V1 (date de création imposée)", () => {
      const imposed = "2025-03-04T05:06:07.000Z"

      test("le rôle système : la ligne du journal est datée de la création de la fiche, la session en est l'auteur", async () => {
        actAs(admin)

        await EmployeesServicesImpl.create({
          ...validCreate,
          createdAt: imposed,
        })

        expect(recorded()).toMatchObject({
          authorId: ACTOR,
          action: "employee.created",
          createdAt: new Date(imposed),
        })
      })

      test("un autre rôle ne peut pas antidater le journal : la ligne est datée à l'écriture, la fiche garde la date imposée", async () => {
        actAs(manager)

        await EmployeesServicesImpl.create({
          ...validCreate,
          createdAt: imposed,
        })

        expect(recorded()).not.toHaveProperty("createdAt")
        expect(write.create).toHaveBeenCalledWith(
          expect.objectContaining({ createdAt: new Date(imposed) }),
          expect.anything(),
          expect.anything()
        )
      })

      test("le rôle système sans date imposée : la ligne n'est pas datée", async () => {
        actAs(admin)

        await EmployeesServicesImpl.create(validCreate)

        expect(recorded()).not.toHaveProperty("createdAt")
      })
    })
  })

  describe("update", () => {
    test("écrit employee.updated : ancien et nouveau de chaque champ modifié, dans l'ordre du catalogue ; l'ancien nom reste cherchable", async () => {
      write.update.mockImplementation(async () => {
        world.row = rowOf(agent, { firstName: "Marc", phone: "555-9999" })
        world.sectors = ["San Andreas", "Los Santos"]
        world.zones = [SUD]
      })
      await EmployeesServicesImpl.update("employee-id", {
        firstName: "Marc",
        phone: "555-9999",
        sectors: ["San Andreas", "Los Santos"],
        zoneIds: [SUD.id],
      })

      expect(audit.record).toHaveBeenCalledTimes(1)
      expect(recorded()).toEqual({
        authorId: ACTOR,
        action: "employee.updated",
        targetId: "employee-id",
        targetLabel: "Marc Weston",
        searchTerms: ["555-9999", "Dominic Weston"],
        data: {
          changes: [
            { field: "firstName", from: "Dominic", to: "Marc" },
            { field: "phone", from: "555-1728", to: "555-9999" },
            {
              field: "sectors",
              added: [{ id: "Los Santos", name: "Los Santos" }],
              removed: [],
            },
            {
              field: "zoneIds",
              added: [{ id: "zone-sud", name: "Sud" }],
              removed: [{ id: "zone-nord", name: "Nord" }],
            },
          ],
        },
      })
    })

    test("renvoyer les mêmes valeurs n'écrit aucune ligne", async () => {
      await EmployeesServicesImpl.update("employee-id", {
        firstName: "Dominic",
        phone: "555-1728",
      })
      expect(write.update).toHaveBeenCalledTimes(1)
      expect(audit.record).not.toHaveBeenCalled()
    })

    test("l'IBAN et la date de naissance vidés s'écrivent « de … à rien »", async () => {
      write.update.mockImplementation(async () => {
        world.row = rowOf(agent, { iban: null, birthDate: null })
      })
      await EmployeesServicesImpl.update("employee-id", {
        iban: "",
        birthDate: "",
      })
      expect(recorded().data?.changes).toEqual([
        { field: "birthDate", from: "1994-04-12", to: null },
        { field: "iban", from: "068NOF", to: null },
      ])
    })

    test("un refus (rang supérieur) n'écrit rien", async () => {
      world.row = rowOf(manager)
      await expect(
        EmployeesServicesImpl.update("employee-id", { firstName: "Marc" })
      ).rejects.toBeInstanceOf(Forbidden)
      expect(audit.record).not.toHaveBeenCalled()
    })
  })

  describe("updatePhoto", () => {
    beforeEach(() => {
      world.row = rowOf(agent, { photoId: "media-old" })
      actAs(employe, "user-1")
    })

    test("écrit employee.updated : l'ancienne et la nouvelle photo, par leur nom de fichier (jamais leur contenu)", async () => {
      write.setPhoto.mockImplementation(async () => {
        world.row = rowOf(agent, { photoId: "media-new" })
      })
      await EmployeesServicesImpl.updatePhoto("employee-id", {
        photoId: "media-new",
      })

      expect(audit.record).toHaveBeenCalledTimes(1)
      expect(recorded()).toMatchObject({
        authorId: ACTOR,
        action: "employee.updated",
        data: {
          changes: [
            {
              field: "photoId",
              added: [{ id: "media-new", name: "portrait.png" }],
              removed: [{ id: "media-old", name: "ancienne.png" }],
            },
          ],
        },
      })
    })

    test("retirer la photo n'écrit que son retrait", async () => {
      write.setPhoto.mockImplementation(async () => {
        world.row = rowOf(agent, { photoId: null })
      })
      await EmployeesServicesImpl.updatePhoto("employee-id", { photoId: null })
      expect(recorded().data?.changes).toEqual([
        {
          field: "photoId",
          added: [],
          removed: [{ id: "media-old", name: "ancienne.png" }],
        },
      ])
    })

    test("la même photo n'écrit rien", async () => {
      await EmployeesServicesImpl.updatePhoto("employee-id", {
        photoId: "media-old",
      })
      expect(write.setPhoto).not.toHaveBeenCalled()
      expect(audit.record).not.toHaveBeenCalled()
    })

    test("un média qui ne se lit plus : son identifiant tient lieu de nom, l'action réussit", async () => {
      world.row = rowOf(agent, { photoId: "media-gone" })
      write.setPhoto.mockImplementation(async () => {
        world.row = rowOf(agent, { photoId: "media-new" })
      })
      await EmployeesServicesImpl.updatePhoto("employee-id", {
        photoId: "media-new",
      })
      expect(recorded().data?.changes).toEqual([
        {
          field: "photoId",
          added: [{ id: "media-new", name: "portrait.png" }],
          removed: [{ id: "media-gone", name: "media-gone" }],
        },
      ])
    })
  })

  describe("updateMyProfile", () => {
    test("sa propre fiche : il en est l'auteur, seuls les champs modifiés sont écrits", async () => {
      actAs(employe, "user-1")
      read.findByUserId.mockImplementation(async () => world.row.employee)
      write.updateProfile.mockImplementation(async () => {
        world.row = rowOf(agent, { lastName: "Weston-Cruz", phone: "555-0001" })
      })
      await EmployeesServicesImpl.updateMyProfile({
        firstName: "Dominic",
        lastName: "Weston-Cruz",
        birthDate: "1994-04-12",
        phone: "555-0001",
      })

      expect(audit.record).toHaveBeenCalledTimes(1)
      expect(recorded()).toMatchObject({
        authorId: ACTOR,
        action: "employee.updated",
        targetId: "employee-id",
        data: {
          changes: [
            { field: "lastName", from: "Weston", to: "Weston-Cruz" },
            { field: "phone", from: "555-1728", to: "555-0001" },
          ],
        },
      })
    })
  })

  describe("changeRole", () => {
    // `user-1` : le compte de la fiche ; le grade change par `updateUser` de Better Auth.
    const giveRole = (role: Role) =>
      adapter.updateUser.mockImplementation(async () => {
        world.row = rowOf(role)
      })

    test("écrit employee.updated : l'ancien et le nouveau grade, figés par leur nom", async () => {
      world.row = rowOf(employe)
      giveRole(agent)
      await EmployeesServicesImpl.changeRole("employee-id", { roleId: "agent" })

      expect(audit.record).toHaveBeenCalledTimes(1)
      expect(recorded()).toMatchObject({
        authorId: ACTOR,
        action: "employee.updated",
        targetLabel: "Dominic Weston",
        data: {
          changes: [
            {
              field: "roleId",
              from: { id: "employe", label: "Employé" },
              to: { id: "agent", label: "Agent immobilier" },
            },
          ],
        },
      })
    })

    test("les noms des deux grades sont aussi écrits en clair dans le contexte, à côté des identifiants de `changes`", async () => {
      world.row = rowOf(employe)
      giveRole(agent)
      await EmployeesServicesImpl.changeRole("employee-id", { roleId: "agent" })
      expect(recorded().data?.context).toEqual({
        previousRole: "Employé",
        role: "Agent immobilier",
      })
    })

    test("une autre modification de la fiche n'écrit pas ce contexte", async () => {
      write.update.mockImplementation(async () => {
        world.row = rowOf(agent, { phone: "555-9999" })
      })
      await EmployeesServicesImpl.update("employee-id", { phone: "555-9999" })
      expect(recorded().data).not.toHaveProperty("context")
    })

    test("le grade que l'employé a déjà n'écrit rien", async () => {
      world.row = rowOf(agent)
      await EmployeesServicesImpl.changeRole("employee-id", { roleId: "agent" })
      expect(audit.record).not.toHaveBeenCalled()
    })

    test("un refus (rang supérieur, son propre compte) n'écrit rien", async () => {
      world.row = rowOf(manager)
      await expect(
        EmployeesServicesImpl.changeRole("employee-id", { roleId: "agent" })
      ).rejects.toBeInstanceOf(Forbidden)
      actAs(manager, "user-1")
      world.row = rowOf(agent)
      await expect(
        EmployeesServicesImpl.changeRole("employee-id", { roleId: "employe" })
      ).rejects.toBeInstanceOf(Conflict)
      expect(audit.record).not.toHaveBeenCalled()
    })
  })

  // Une fiche par id, avec son propre compte `user-<id>`, que les écritures simulées font évoluer.
  describe("actions groupées", () => {
    const state: Record<
      string,
      { row: EmployeeRow; zones: { id: string; name: string }[] }
    > = {}
    const rowFor = (id: string, role: Role | null = agent): EmployeeRow => ({
      employee: {
        ...employee,
        id,
        firstName: `Prénom ${id}`,
        lastName: "Test",
      },
      photoKey: null,
      account: accountOf(role, `user-${id}`),
    })
    beforeEach(() => {
      state.a = { row: rowFor("a", employe), zones: [NORD] }
      state.b = { row: rowFor("b", agent), zones: [SUD] }
      read.findById.mockImplementation(async (id) => state[id]?.row ?? null)
      read.findZones.mockImplementation(async (id) => state[id]?.zones ?? [])
    })

    test("changeRoleMany : une ligne par employé dont le grade change, en un lot ; celui qui l'avait déjà n'en a pas", async () => {
      adapter.updateUser.mockImplementation(async (userId: string) => {
        const id = userId.replace("user-", "")
        state[id].row = rowFor(id, agent)
      })
      const result = await EmployeesServicesImpl.changeRoleMany({
        ids: ["a", "b"],
        roleId: "agent",
      })

      expect(result.success).toEqual(["a", "b"])
      expect(audit.recordMany).toHaveBeenCalledTimes(1)
      const events = audit.recordMany.mock.calls[0][0]
      expect(events).toHaveLength(1)
      expect(events[0]).toMatchObject({
        authorId: ACTOR,
        action: "employee.updated",
        targetId: "a",
        targetLabel: "Prénom a Test",
        data: {
          changes: [
            {
              field: "roleId",
              from: { id: "employe", label: "Employé" },
              to: { id: "agent", label: "Agent immobilier" },
            },
          ],
        },
      })
    })

    test("changeRoleMany : un employé refusé n'a pas de ligne, les autres si", async () => {
      state.higher = { row: rowFor("higher", manager), zones: [] }
      adapter.updateUser.mockImplementation(async (userId: string) => {
        const id = userId.replace("user-", "")
        state[id].row = rowFor(id, agent)
      })
      const result = await EmployeesServicesImpl.changeRoleMany({
        ids: ["higher", "a"],
        roleId: "agent",
      })
      expect(result.success).toEqual(["a"])
      expect(result.fail.map((entry) => entry.id)).toEqual(["higher"])
      const events = audit.recordMany.mock.calls[0][0]
      expect(events.map((event) => event.targetId)).toEqual(["a"])
    })

    test("setZonesMany : une ligne par employé dont l'affectation change", async () => {
      write.update.mockImplementation(
        async (id: string, _fields, _sectors, zoneIds) => {
          state[id].zones = (zoneIds ?? []).map((zoneId) =>
            zoneId === SUD.id ? SUD : NORD
          )
        }
      )
      const result = await EmployeesServicesImpl.setZonesMany({
        ids: ["a", "b"],
        zoneIds: [SUD.id],
      })

      expect(result.success).toEqual(["a", "b"])
      const events = audit.recordMany.mock.calls[0][0]
      // `b` était déjà dans le Sud : rien n'a changé pour lui.
      expect(events).toHaveLength(1)
      expect(events[0]).toMatchObject({
        action: "employee.updated",
        targetId: "a",
        data: {
          changes: [
            {
              field: "zoneIds",
              added: [{ id: "zone-sud", name: "Sud" }],
              removed: [{ id: "zone-nord", name: "Nord" }],
            },
          ],
        },
      })
    })
  })

  describe("suspensions", () => {
    const FROM = new Date("2026-11-01T10:00:00.000Z")
    const UNTIL = new Date("2099-01-01T00:00:00.000Z")

    test("suspend écrit employee.suspended : le motif et les dates dans le contexte", async () => {
      await EmployeesServicesImpl.suspend("employee-id", {
        reason: "Absences répétées",
        startedAt: FROM,
        endedAt: UNTIL,
      })

      expect(audit.recordMany).toHaveBeenCalledTimes(1)
      expect(audit.recordMany).toHaveBeenCalledWith([
        {
          authorId: ACTOR,
          action: "employee.suspended",
          targetId: "employee-id",
          targetLabel: "Dominic Weston",
          searchTerms: ["555-1728"],
          data: {
            context: {
              reason: "Absences répétées",
              startedAt: FROM.toISOString(),
              endedAt: UNTIL.toISOString(),
            },
          },
        },
      ])
    })

    test("une suspension sans fin écrit `endedAt: null`", async () => {
      await EmployeesServicesImpl.suspend("employee-id", {
        reason: "Enquête",
        startedAt: FROM,
        endedAt: null,
      })
      const [event] = audit.recordMany.mock.calls[0][0]
      expect(event.data?.context).toMatchObject({ endedAt: null })
    })

    test("la fermeture des sessions est un nettoyage au mieux : si elle échoue, la suspension posée est quand même journalisée", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {})
      adapter.deleteUserSessions.mockRejectedValueOnce(new Error("panne"))
      await EmployeesServicesImpl.suspend("employee-id", {
        reason: "Enquête",
        endedAt: UNTIL,
      })
      expect(audit.recordMany.mock.calls[0][0].map((e) => e.action)).toEqual([
        "employee.suspended",
      ])
    })

    test("un refus (déjà suspendu, rang supérieur) n'écrit rien", async () => {
      world.row = {
        employee,
        photoKey: null,
        account: accountOf(agent, "user-1", true),
      }
      await expect(
        EmployeesServicesImpl.suspend("employee-id", {
          reason: "Enquête",
          endedAt: UNTIL,
        })
      ).rejects.toBeInstanceOf(Conflict)
      expect(audit.recordMany).toHaveBeenCalledWith([])
    })

    test("suspendMany : une ligne par suspension réellement posée, en un lot", async () => {
      const rows: Record<string, EmployeeRow> = {
        a: {
          employee: { ...employee, id: "a" },
          photoKey: null,
          account: accountOf(agent, "user-a"),
        },
        b: {
          employee: { ...employee, id: "b" },
          photoKey: null,
          account: accountOf(agent, "user-b", true),
        },
      }
      read.findById.mockImplementation(async (id) => rows[id] ?? null)
      const result = await EmployeesServicesImpl.suspendMany({
        ids: ["a", "b"],
        reason: "Enquête",
        startedAt: FROM,
        endedAt: UNTIL,
      })
      expect(result.success).toEqual(["a"])
      expect(result.fail.map((entry) => entry.id)).toEqual(["b"])
      const events = audit.recordMany.mock.calls[0][0]
      expect(events.map((event) => event.targetId)).toEqual(["a"])
    })

    test("lift écrit employee.suspension-lifted, sans contexte", async () => {
      world.row = {
        employee,
        photoKey: null,
        account: accountOf(agent, "user-1", true),
      }
      await EmployeesServicesImpl.lift("employee-id")
      expect(audit.recordMany).toHaveBeenCalledWith([
        {
          authorId: ACTOR,
          action: "employee.suspension-lifted",
          targetId: "employee-id",
          targetLabel: "Dominic Weston",
          searchTerms: ["555-1728"],
        },
      ])
    })

    test("lever la suspension d'un compte qui n'est pas suspendu n'écrit rien", async () => {
      await expect(
        EmployeesServicesImpl.lift("employee-id")
      ).rejects.toBeInstanceOf(Conflict)
      expect(audit.recordMany).not.toHaveBeenCalledWith([
        expect.objectContaining({ action: "employee.suspension-lifted" }),
      ])
    })

    test("liftMany : une ligne par suspension réellement levée", async () => {
      const rows: Record<string, EmployeeRow> = {
        a: {
          employee: { ...employee, id: "a" },
          photoKey: null,
          account: accountOf(agent, "user-a", true),
        },
        b: {
          employee: { ...employee, id: "b" },
          photoKey: null,
          account: accountOf(agent, "user-b", false),
        },
      }
      read.findById.mockImplementation(async (id) => rows[id] ?? null)
      const result = await EmployeesServicesImpl.liftMany({ ids: ["a", "b"] })
      expect(result.success).toEqual(["a"])
      const events = audit.recordMany.mock.calls[0][0]
      expect(events.map((event) => [event.action, event.targetId])).toEqual([
        ["employee.suspension-lifted", "a"],
      ])
    })
  })

  describe("delete", () => {
    test("une fiche sans compte : employee.deleted, l'instantané de la fiche écrit après l'archivage", async () => {
      world.row = { employee, photoKey: null, account: null }
      await EmployeesServicesImpl.delete("employee-id")

      expect(adapter.deleteUser).not.toHaveBeenCalled()
      expect(audit.recordMany).toHaveBeenCalledTimes(1)
      expect(audit.recordMany).toHaveBeenCalledWith([
        {
          authorId: ACTOR,
          action: "employee.deleted",
          targetId: "employee-id",
          targetLabel: "Dominic Weston",
          searchTerms: ["555-1728"],
          data: {
            snapshot: {
              firstName: "Dominic",
              lastName: "Weston",
              gender: "male",
              birthDate: "1994-04-12",
              phone: "555-1728",
              iban: "068NOF",
              sectors: [{ id: "San Andreas", name: "San Andreas" }],
              zoneIds: [{ id: "zone-nord", name: "Nord" }],
            },
          },
        },
      ])
      expect(write.archive.mock.invocationCallOrder[0]).toBeLessThan(
        audit.recordMany.mock.invocationCallOrder[0]
      )
    })

    test("une fiche avec un compte n'écrit que `account.deleted` : pas de seconde ligne pour la fiche archivée", async () => {
      await EmployeesServicesImpl.delete("employee-id")
      const events = audit.recordMany.mock.calls[0][0]
      expect(events.map((event) => event.action)).toEqual(["account.deleted"])
    })

    test("deleteMany : une ligne par fiche, `account.deleted` pour celle qui a un compte, `employee.deleted` pour l'autre ; un refus n'en a pas", async () => {
      const rows: Record<string, EmployeeRow> = {
        a: {
          employee: { ...employee, id: "a" },
          photoKey: null,
          account: accountOf(agent, "user-a"),
        },
        b: {
          employee: { ...employee, id: "b" },
          photoKey: null,
          account: null,
        },
        higher: {
          employee: { ...employee, id: "higher" },
          photoKey: null,
          account: accountOf(manager, "user-higher"),
        },
      }
      read.findById.mockImplementation(async (id) => rows[id] ?? null)
      const result = await EmployeesServicesImpl.deleteMany({
        ids: ["a", "higher", "b"],
      })
      expect(result.success).toEqual(["a", "b"])
      const events = audit.recordMany.mock.calls[0][0]
      expect(events.map((event) => [event.action, event.targetId])).toEqual([
        ["account.deleted", "user-a"],
        ["employee.deleted", "b"],
      ])
    })

    test("un archivage qui échoue n'écrit pas `employee.deleted`", async () => {
      world.row = { employee, photoKey: null, account: null }
      write.archive.mockRejectedValueOnce(new Error("base injoignable"))
      await expect(EmployeesServicesImpl.delete("employee-id")).rejects.toThrow(
        "base injoignable"
      )
      expect(audit.recordMany).toHaveBeenCalledWith([])
    })
  })
})
