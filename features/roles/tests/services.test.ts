// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { DEFAULT_ROLES } from "@/core/roles"
import type { RolesSqlInfer } from "@/db/schemas"

import {
  actionsIn,
  ALL_PERMISSIONS,
  PERMISSION_KEYS,
  RENAMED_RESOURCES,
  SYSTEM_ONLY_PERMISSIONS,
  type Permission,
} from "../entities/permissions"
import { RolesReadRepositoriesImpl } from "../repositories/read"
import { RolesWriteRepositoriesImpl } from "../repositories/write"
import { RolesServicesImpl } from "../services"

vi.mock("@/features/audit/services", async () => {
  const diff = await vi.importActual<
    typeof import("@/features/audit/entities/audit-diff")
  >("@/features/audit/entities/audit-diff")
  return {
    AuditServicesImpl: {
      record: vi.fn(),
      changes: diff.auditChanges,
      values: diff.auditValues,
    },
  }
})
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
  RolesWriteRepositoriesImpl: {
    create: vi.fn(),
    renameResource: vi.fn(),
    addPermissions: vi.fn(),
  },
}))

// Ce que le seed donne au Patron : tout le catalogue, sauf ce que le système se réserve et ce qui s'accorde depuis la
// page Rôles.
const PATRON_ACTIONS = ALL_PERMISSIONS.filter(
  (action) =>
    !SYSTEM_ONLY_PERMISSIONS.includes(action) && !action.startsWith("mcp:")
)

const read = vi.mocked(RolesReadRepositoriesImpl)
const write = vi.mocked(RolesWriteRepositoriesImpl)

function roleRow(overrides: Partial<RolesSqlInfer> = {}): RolesSqlInfer {
  return {
    id: "role-id",
    name: "Manager",
    level: 3,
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
        "account:suspend",
        "account:create",
        "role:update",
      ])
    ).toEqual([
      "account:read",
      "account:create",
      "account:suspend",
      "role:read",
      "role:update",
    ])
  })
})

describe("canManage", () => {
  const admin = { kind: "system", level: 1 } as const
  const patron = { kind: "default", level: 2 } as const
  const manager = { kind: "custom", level: 3 } as const

  test("l'Admin gère tout sauf le rôle système", () => {
    expect(RolesServicesImpl.canManage(admin, patron)).toBe(true)
    expect(RolesServicesImpl.canManage(admin, manager)).toBe(true)
    expect(RolesServicesImpl.canManage(admin, admin)).toBe(false)
  })

  test("un rôle ne gère que les rangs strictement inférieurs", () => {
    expect(
      RolesServicesImpl.canManage(manager, { kind: "custom", level: 4 })
    ).toBe(true)
    expect(
      RolesServicesImpl.canManage(manager, { kind: "custom", level: 3 })
    ).toBe(false)
    expect(
      RolesServicesImpl.canManage(manager, { kind: "custom", level: 2 })
    ).toBe(false)
  })

  test("les rôles par défaut se gèrent comme les autres : selon le rang", () => {
    // Le Patron, de rang plus haut, gère un rôle par défaut situé sous lui (l'Employé du seed).
    expect(
      RolesServicesImpl.canManage(patron, { kind: "default", level: 4 })
    ).toBe(true)
    // Ni lui-même, ni un rôle par défaut de rang égal ou supérieur.
    expect(RolesServicesImpl.canManage(patron, patron)).toBe(false)
    expect(RolesServicesImpl.canManage(manager, patron)).toBe(false)
    expect(
      RolesServicesImpl.canManage(manager, { kind: "default", level: 4 })
    ).toBe(true)
  })

  test("personne ne gère le rôle système, quel que soit le rang", () => {
    expect(
      RolesServicesImpl.canManage(patron, { kind: "system", level: 4 })
    ).toBe(false)
    expect(
      RolesServicesImpl.canManage(manager, { kind: "system", level: 9 })
    ).toBe(false)
  })
})

describe("canGrant", () => {
  test("on ne donne que les droits qu'on possède", () => {
    const actor = {
      kind: "custom",
      level: 3,
      permissions: ["account:read", "account:suspend"],
    } as const
    expect(RolesServicesImpl.canGrant(actor, ["account:suspend"])).toBe(true)
    expect(RolesServicesImpl.canGrant(actor, ["account:delete"])).toBe(false)
  })

  test("role:delete s'accorde comme les autres actions : à qui la possède", () => {
    const patron = {
      kind: "default",
      level: 2,
      permissions: ["role:read", "role:delete"],
    } as const
    expect(RolesServicesImpl.canGrant(patron, ["role:delete"])).toBe(true)
    expect(
      RolesServicesImpl.canGrant(
        { kind: "custom", level: 3, permissions: ["role:read"] },
        ["role:delete"]
      )
    ).toBe(false)
  })

  test("une action réservée au système (import:run) n'est accordée par aucun rôle autre que l'Admin", () => {
    const patron = {
      kind: "default",
      level: 2,
      permissions: ["import:run"],
    } as const
    expect(RolesServicesImpl.canGrant(patron, ["import:run"])).toBe(false)
    expect(
      RolesServicesImpl.canGrant(
        { kind: "system", level: 1, permissions: [] },
        ["import:run"]
      )
    ).toBe(true)
  })
})

describe("getById", () => {
  test("le rôle système reçoit tout le catalogue", async () => {
    read.findById.mockResolvedValue(roleRow({ kind: "system", level: 1 }))
    const role = await RolesServicesImpl.getById("role-id")
    expect(role?.permissions).toEqual([...PERMISSION_KEYS])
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
      roleRow({ id: "admin", name: "Admin", level: 1, kind: "system" }),
      roleRow({ id: "agent", name: "Agent", level: 4 }),
    ])
    read.findPermissions.mockResolvedValue(["client:read"])
    expect(await RolesServicesImpl.list()).toEqual([
      {
        id: "admin",
        name: "Admin",
        level: 1,
        kind: "system",
        permissions: [...PERMISSION_KEYS],
      },
      {
        id: "agent",
        name: "Agent",
        level: 4,
        kind: "custom",
        permissions: ["client:read"],
      },
    ])
    // Le rôle système reçoit tout le catalogue sans lecture en base.
    expect(read.findPermissions).toHaveBeenCalledTimes(1)
  })
})

describe("contrôle total", () => {
  test("`link:*` se déplie en toutes les actions de la page, et reste dans la liste", async () => {
    read.findById.mockResolvedValue(roleRow({ kind: "custom", level: 4 }))
    read.findPermissions.mockResolvedValue(["client:read", "link:*"])
    const role = await RolesServicesImpl.getById("role-id")
    expect(role?.permissions).toEqual([
      "client:read",
      "link:read",
      "link:create",
      "link:update",
      "link:delete",
      "link:publish",
      "link:*",
    ])
    // `hasPermission` n'a donc besoin de chercher qu'une action précise.
    expect(
      RolesServicesImpl.hasPermission(role!.permissions, "link:publish")
    ).toBe(true)
    expect(
      RolesServicesImpl.hasPermission(role!.permissions, "client:update")
    ).toBe(false)
  })

  test("une clé qui n'est pas au catalogue est ignorée, `link:*` compris s'il n'existe plus", async () => {
    read.findById.mockResolvedValue(roleRow({ kind: "custom", level: 4 }))
    read.findPermissions.mockResolvedValue([
      "ghost:*",
      "ghost:read",
      "client:read",
    ])
    const role = await RolesServicesImpl.getById("role-id")
    expect(role?.permissions).toEqual(["client:read"])
  })

  test("`withImpliedRead` garde le contrôle total et ajoute « Voir »", () => {
    expect(
      RolesServicesImpl.withImpliedRead(["link:*", "client:update"])
    ).toEqual(["client:read", "client:update", "link:read", "link:*"])
  })

  test("canGrant juge un contrôle total sur chacune de ses actions", () => {
    const actor: Parameters<typeof RolesServicesImpl.canGrant>[0] = {
      level: 3,
      kind: "custom",
      permissions: ["link:read", "link:create", "link:update", "link:delete"],
    }
    expect(RolesServicesImpl.canGrant(actor, ["link:create"])).toBe(true)
    // Il manque `link:publish` : le contrôle total de `link` n'est pas accordable.
    expect(RolesServicesImpl.canGrant(actor, ["link:*"])).toBe(false)
    expect(
      RolesServicesImpl.canGrant(
        { ...actor, permissions: [...actor.permissions, "link:publish"] },
        ["link:*"]
      )
    ).toBe(true)
  })
})

describe("renameLegacyPermissions", () => {
  test("renomme chaque ancienne ressource du catalogue et additionne les lignes converties", async () => {
    write.renameResource.mockResolvedValue(3)

    await expect(RolesServicesImpl.renameLegacyPermissions()).resolves.toBe(
      Object.keys(RENAMED_RESOURCES).length * 3
    )

    expect(write.renameResource).toHaveBeenCalledWith(
      "sale-location",
      "transaction"
    )
  })

  test("sans ligne à convertir, renvoie 0", async () => {
    write.renameResource.mockResolvedValue(0)

    await expect(RolesServicesImpl.renameLegacyPermissions()).resolves.toBe(0)
  })
})

describe("seedDefaults", () => {
  test("crée Admin, Patron, Manageur et Employé, le Patron avec le contrôle total des rôles", async () => {
    read.findByKind.mockResolvedValue(null)
    read.findByKindAndName.mockResolvedValue(null)
    write.create.mockImplementation(async (data) =>
      roleRow({ ...data, id: data.name })
    )
    read.findPermissions.mockResolvedValue([])

    await RolesServicesImpl.seedDefaults()

    expect(write.create).toHaveBeenCalledTimes(4)
    const [adminCall, patronCall, managerCall, employeeCall] =
      write.create.mock.calls
    // Dans l'ordre des rangs, chacun avec la définition de `core/roles.ts`.
    expect(adminCall[0]).toMatchObject(DEFAULT_ROLES.admin)
    expect(adminCall[1]).toEqual([])
    expect(patronCall[0]).toMatchObject(DEFAULT_ROLES.patron)
    // Le Patron a le contrôle total de chaque ressource (`resource:*`), celles de « Locations - Ventes » comprises.
    expect(patronCall[1]).toEqual(
      expect.arrayContaining([
        "account:*",
        "property:*",
        "tax:*",
        "transaction-type:*",
        "transaction:*",
        // La page « Marges, taxes et secteurs » : ses trois ressources, secteurs (`zone`) compris.
        "zone:*",
        "available-properties:*",
        // La page « Types et catégories de biens » : le Patron a son contrôle total dès la création du rôle.
        "manage-property-types-and-categories:*",
        // Le lien « Biens » du menu « Gestion de l'entreprise » : il demande `manage-property:read`.
        "manage-property:*",
      ])
    )
    // Sans ligne par action quand un contrôle total la couvre.
    expect(patronCall[1]).not.toContain("account:create")
    expect(patronCall[1]).not.toContain("zone:delete")
    expect(patronCall[1]).not.toContain("transaction:create")
    // Le peuplement du suivi des transactions est réservé au système : ni `transaction-stats:*`, ni l'action,
    // mais le Patron lit les statistiques.
    expect(patronCall[1]).not.toContain("transaction-stats:*")
    expect(patronCall[1]).not.toContain("transaction-stats:populate")
    expect(patronCall[1]).toContain("transaction-stats:read")
    // `role:delete` n'est plus réservée au système : le Patron d'une base neuve a le contrôle total de `role`.
    expect(patronCall[1]).toContain("role:*")
    expect(patronCall[1]).not.toContain("role:delete")
    // L'onglet MCP s'accorde depuis la page Rôles : le seed ne le donne pas au Patron.
    expect(patronCall[1]).not.toContain("mcp:*")
    expect(patronCall[1]).not.toContain("mcp:read")
    expect(patronCall[1]).not.toContain("mcp:write")
    // Au bout du compte, toutes les actions du catalogue sauf celles du système (le peuplement, la reprise, le journal)
    // et celles à accorder.
    expect(actionsIn(patronCall[1] as Permission[])).toEqual(PATRON_ACTIONS)
    expect(managerCall[0]).toMatchObject(DEFAULT_ROLES.manager)
    expect(employeeCall[0]).toMatchObject(DEFAULT_ROLES.employee)
    expect(employeeCall[1]).toEqual([
      "dashboard:read",
      "client:read",
      "property:read",
      "audit-log:read",
      "link:read",
      "link:create",
      "link:update",
      "link:delete",
    ])
    // Le Manageur démarre avec les mêmes droits que l'Employé, un rang au-dessus.
    expect(managerCall[1]).toEqual(employeeCall[1])
    expect(DEFAULT_ROLES.manager.level).toBeLessThan(
      DEFAULT_ROLES.employee.level
    )
  })

  test("ne recrée pas un rôle existant", async () => {
    read.findByKind.mockResolvedValue(roleRow({ kind: "system", level: 1 }))
    read.findByKindAndName.mockImplementation(async (kind, name) =>
      roleRow({ kind, name, level: name === "Patron" ? 2 : 3 })
    )
    read.findPermissions.mockResolvedValue([])
    await RolesServicesImpl.seedDefaults()
    expect(write.create).not.toHaveBeenCalled()
  })

  test("crée le Manageur et l'Employé quand seul le Patron existe (ils sont tous `default`)", async () => {
    read.findByKind.mockResolvedValue(roleRow({ kind: "system", level: 1 }))
    read.findByKindAndName.mockImplementation(async (kind, name) =>
      name === "Patron" ? roleRow({ kind, name, level: 2 }) : null
    )
    write.create.mockImplementation(async (data) =>
      roleRow({ ...data, id: data.name })
    )
    read.findPermissions.mockResolvedValue([])

    const { manager, employee } = await RolesServicesImpl.seedDefaults()

    expect(write.create).toHaveBeenCalledTimes(2)
    expect(manager).toMatchObject({ name: "Manageur", kind: "default" })
    expect(employee).toMatchObject({ name: "Employé", kind: "default" })
  })
})

describe("completeDefaultPermissions", () => {
  // Les rôles par défaut d'une base existante, avec les permissions que chacun porte déjà (par nom).
  function storeRoles(stored: Record<string, string[]>) {
    read.findByKindAndName.mockImplementation(async (kind, name) =>
      name in stored ? roleRow({ id: name, kind, name }) : null
    )
    read.findPermissions.mockImplementation(async (id) => stored[id] ?? [])
  }

  function addedTo(roleId: string) {
    return write.addPermissions.mock.calls
      .filter(([id]) => id === roleId)
      .flatMap(([, permissions]) => permissions)
  }

  test("un Patron créé avant l'ajout de pages reçoit le contrôle total des ressources qui lui manquent", async () => {
    // La liste d'un Patron seedé avant « Comptes », « Décorateurs », « Charges » et le suivi des revenus.
    storeRoles({
      Patron: [
        "role:read",
        "role:create",
        "role:update",
        "dashboard:read",
        "dashboard:read-team-stats",
        "audit-log:read",
        "client:*",
        "property:*",
        "property-type:*",
        "property-category:*",
        "transaction-type:*",
        "employee:*",
        "link:*",
        "transaction:*",
        "available-properties:*",
      ],
      Manageur: ["client:read"],
      Employé: ["client:read"],
    })

    const [patron] = await RolesServicesImpl.completeDefaultPermissions()

    expect(patron.name).toBe("Patron")
    expect(patron.added).toEqual(
      expect.arrayContaining([
        "account:*",
        "tax:*",
        "decorator:*",
        "charges:*",
        "manage-catalog:*",
        "manage-property-exceptions:*",
        // La page « Types et catégories de biens », ajoutée au catalogue après la création du Patron.
        "manage-property-types-and-categories:*",
        // Ajoutée au catalogue après la création du Patron : le lien « Biens » du menu.
        "manage-property:*",
        "transaction-stats:read",
      ])
    )
    expect(addedTo("Patron")).toEqual(patron.added)
    // Une ressource déjà présente n'est pas redéfinie, même incomplète (`audit-log` n'a que `read`).
    expect(patron.added.some((p) => p.startsWith("client:"))).toBe(false)
    expect(patron.added.some((p) => p.startsWith("audit-log:"))).toBe(false)
    // `role` a déjà des lignes (lire, créer, modifier) : le seed n'y ajoute pas `role:delete`, un Patron existant
    // ne l'obtient que de l'Admin, depuis la page Rôles.
    expect(patron.added).not.toContain("role:delete")
    expect(patron.added).not.toContain("role:*")
    // Une ressource à accorder depuis la page Rôles ne s'ajoute pas non plus.
    expect(patron.added).not.toContain("mcp:*")
    expect(patron.added).not.toContain("mcp:read")
    expect(patron.added).not.toContain("mcp:write")
    // Ce que le système se réserve ne s'ajoute jamais.
    expect(patron.added).not.toContain("transaction-stats:populate")
    expect(patron.added).not.toContain("transaction-stats:*")
  })

  test("un rôle par défaut sans aucune ligne reçoit toutes ses permissions de départ", async () => {
    storeRoles({ Patron: [], Manageur: [], Employé: [] })

    const [patron, manager, employee] =
      await RolesServicesImpl.completeDefaultPermissions()

    expect(actionsIn(patron.added)).toEqual(PATRON_ACTIONS)
    const entryGrade = [
      "dashboard:read",
      "client:read",
      "property:read",
      "audit-log:read",
      "link:read",
      "link:create",
      "link:update",
      "link:delete",
    ]
    expect(manager.added).toEqual(entryGrade)
    expect(employee.added).toEqual(entryGrade)
  })

  test("un rôle qui a déjà des droits sur une ressource la garde telle quelle : une action retirée n'est pas rétablie", async () => {
    storeRoles({
      Patron: [],
      Manageur: [],
      // L'Admin a retiré `link:delete` et `link:update` de l'Employé, et lui a donné `property:update`.
      Employé: [
        "dashboard:read",
        "client:read",
        "property:read",
        "property:update",
        "audit-log:read",
        "link:read",
        "link:create",
      ],
    })

    const completions = await RolesServicesImpl.completeDefaultPermissions()

    expect(completions.find((c) => c.name === "Employé")?.added).toEqual([])
    expect(addedTo("Employé")).toEqual([])
  })

  test("est idempotente : un rôle complet ne reçoit rien et aucune écriture n'est lancée", async () => {
    storeRoles({
      Patron: [
        ...ALL_PERMISSIONS.filter(
          (action) => !SYSTEM_ONLY_PERMISSIONS.includes(action)
        ),
      ],
      Manageur: [
        "dashboard:read",
        "client:read",
        "property:read",
        "audit-log:read",
        "link:*",
      ],
      Employé: [
        "dashboard:read",
        "client:read",
        "property:read",
        "audit-log:read",
        "link:*",
      ],
    })

    const completions = await RolesServicesImpl.completeDefaultPermissions()

    expect(completions.map((c) => c.added)).toEqual([[], [], []])
    expect(write.addPermissions).not.toHaveBeenCalled()
  })

  test("ne touche ni l'Admin ni un rôle par défaut absent", async () => {
    // Seul le Patron existe : le Manageur et l'Employé sont ignorés (c'est `seedDefaults` qui les crée).
    storeRoles({ Patron: [] })

    const completions = await RolesServicesImpl.completeDefaultPermissions()

    expect(completions.map((c) => c.name)).toEqual(["Patron"])
    // L'Admin (kind `system`) n'est jamais cherché : pas de ligne en base pour lui.
    expect(read.findByKind).not.toHaveBeenCalled()
    for (const [kind] of read.findByKindAndName.mock.calls) {
      expect(kind).toBe("default")
    }
    expect(write.create).not.toHaveBeenCalled()
  })
})

describe("completeDefaultPermissions — une page ajoutée au catalogue après la création du Patron", () => {
  // Un Patron créé avant la ressource `zone` : il n'a aucune ligne `zone:*`. Le Manageur et l'Employé
  // ont déjà leurs droits d'entrée.
  const ENTRY = [
    "dashboard:read",
    "client:read",
    "property:read",
    "audit-log:read",
    "link:read",
    "link:create",
    "link:update",
    "link:delete",
  ]

  test("le Patron reçoit le contrôle total des secteurs, sans rien retirer ni redéfinir de ce qu'il a", async () => {
    read.findByKindAndName.mockImplementation(async (kind, name) =>
      roleRow({ kind, name, id: name })
    )
    read.findPermissions.mockImplementation(async (id) =>
      id === DEFAULT_ROLES.patron.name
        ? // Une action retirée par l'Admin sur `tax` : le seed la laisse telle quelle.
          ["transaction-type:*", "tax:read", "tax:create", "client:*"]
        : ENTRY
    )
    write.addPermissions.mockResolvedValue(undefined)

    const completions = await RolesServicesImpl.completeDefaultPermissions()

    const patron = completions.find(
      ({ name }) => name === DEFAULT_ROLES.patron.name
    )
    expect(patron?.added).toContain("zone:*")
    // Les ressources déjà présentes (même partiellement) ne sont pas redéfinies.
    expect(patron?.added).not.toContain("tax:*")
    expect(patron?.added).not.toContain("transaction-type:*")
    expect(patron?.added).not.toContain("client:*")
    // Ce Patron n'a aucune ligne `role:*` : il reçoit le contrôle total des rôles, comme n'importe quelle page ajoutée.
    expect(patron?.added).toContain("role:*")
    expect(patron?.added).not.toContain("role:delete")
    expect(write.addPermissions).toHaveBeenCalledWith(
      DEFAULT_ROLES.patron.name,
      expect.arrayContaining(["zone:*"])
    )
  })

  test("le Manageur et l'Employé ne reçoivent pas les secteurs", async () => {
    read.findByKindAndName.mockImplementation(async (kind, name) =>
      roleRow({ kind, name, id: name })
    )
    read.findPermissions.mockImplementation(async () => ENTRY)
    write.addPermissions.mockResolvedValue(undefined)

    const completions = await RolesServicesImpl.completeDefaultPermissions()

    for (const { name, added } of completions) {
      if (name === DEFAULT_ROLES.patron.name) continue
      expect(added).not.toContain("zone:*")
      expect(added).not.toContain("zone:read")
    }
  })

  test("un Patron qui a déjà le contrôle total des secteurs : rien à ajouter", async () => {
    read.findByKindAndName.mockImplementation(async (kind, name) =>
      roleRow({ kind, name, id: name })
    )
    read.findPermissions.mockImplementation(async (id) =>
      id === DEFAULT_ROLES.patron.name
        ? [...PERMISSION_KEYS.map((key) => `${key}:*`)]
        : ENTRY
    )
    write.addPermissions.mockResolvedValue(undefined)

    const completions = await RolesServicesImpl.completeDefaultPermissions()
    const patron = completions.find(
      ({ name }) => name === DEFAULT_ROLES.patron.name
    )
    expect(patron?.added).toEqual([])
  })
})
