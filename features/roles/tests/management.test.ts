// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { Conflict, Forbidden, NotFound } from "@/core/http/http-errors"
import type { RolesSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { AuditServicesImpl } from "@/features/audit/services"
import { ForbiddenError, ValidationError } from "@/lib/errors"

import type { Role } from "../dto/schema"
import {
  ALL_PERMISSIONS,
  PERMISSION_KEYS,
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
vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  RolesReadRepositoriesImpl: {
    findById: vi.fn(),
    findByName: vi.fn(),
    findAll: vi.fn(),
    findPermissions: vi.fn(),
    countMembersByRole: vi.fn(),
    findMembers: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  RolesWriteRepositoriesImpl: {
    createAtLevel: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const audit = vi.mocked(AuditServicesImpl)
const read = vi.mocked(RolesReadRepositoriesImpl)
const write = vi.mocked(RolesWriteRepositoriesImpl)

const admin: Role = {
  id: "admin",
  name: "Admin",
  level: 0,
  kind: "system",
  permissions: [...PERMISSION_KEYS],
}
const patron: Role = {
  id: "patron",
  name: "Patron",
  level: 1,
  kind: "default",
  // Tout le catalogue sauf ce que le système se réserve : `role:delete` compris, un rôle peut la posséder.
  permissions: ALL_PERMISSIONS.filter(
    (p) => !SYSTEM_ONLY_PERMISSIONS.includes(p)
  ),
}
const manager: Role = {
  id: "manager",
  name: "Manager",
  level: 2,
  kind: "custom",
  permissions: [
    "role:read",
    "role:create",
    "role:update",
    "client:read",
    "client:create",
    "client:delete",
  ],
}
const agent: Role = {
  id: "agent",
  name: "Agent",
  level: 3,
  kind: "custom",
  permissions: ["client:read", "client:create", "account:read"],
}

const ROLES = [admin, patron, manager, agent]

function rowOf(role: Role): RolesSqlInfer {
  return {
    id: role.id,
    name: role.name,
    level: role.level,
    kind: role.kind,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  }
}

function actAs(role: Role, employeeId: string | null = null) {
  accounts.requirePermission.mockResolvedValue({
    id: "user",
    name: "Utilisateur",
    email: "user@dynasty8.us",
    employeeId,
    role,
  })
}

beforeEach(() => {
  vi.resetAllMocks()
  read.findById.mockImplementation(async (id) => {
    const role = ROLES.find((candidate) => candidate.id === id)
    return role ? rowOf(role) : null
  })
  read.findPermissions.mockImplementation(
    async (id) => ROLES.find((role) => role.id === id)?.permissions ?? []
  )
  read.findAll.mockResolvedValue(ROLES.map(rowOf))
  read.findByName.mockResolvedValue(null)
  read.countMembersByRole.mockResolvedValue({})
  write.createAtLevel.mockImplementation(async (data) => ({
    ...rowOf(agent),
    ...data,
    id: "created",
    kind: "custom",
  }))
  write.update.mockImplementation(async (id, data) => ({
    ...rowOf(ROLES.find((role) => role.id === id) ?? agent),
    ...data,
  }))
  write.remove.mockResolvedValue(true)
  actAs(admin)
})

describe("collections", () => {
  test("exige role:read", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("role:read")
    )
    await expect(RolesServicesImpl.collections()).rejects.toBeInstanceOf(
      ForbiddenError
    )
    expect(accounts.requirePermission).toHaveBeenCalledWith("role:read")
  })

  test("rend les rôles par rang avec leur nombre de membres", async () => {
    read.countMembersByRole.mockResolvedValue({ patron: 1, manager: 2 })
    const items = await RolesServicesImpl.collections()
    expect(items.map((item) => [item.id, item.memberCount])).toEqual([
      ["admin", 0],
      ["patron", 1],
      ["manager", 2],
      ["agent", 0],
    ])
  })

  test("`editable` suit la règle de rang de l'utilisateur connecté", async () => {
    actAs(patron)
    const items = await RolesServicesImpl.collections()
    expect(items.map((item) => [item.id, item.editable])).toEqual([
      ["admin", false],
      ["patron", false],
      ["manager", true],
      ["agent", true],
    ])

    actAs(manager)
    const asManager = await RolesServicesImpl.collections()
    expect(asManager.filter((item) => item.editable).map((i) => i.id)).toEqual([
      "agent",
    ])
  })

  test("le rôle système reçoit tout le catalogue, modifiable par personne", async () => {
    const [first] = await RolesServicesImpl.collections()
    expect(first.permissions).toEqual([...PERMISSION_KEYS])
    expect(first.editable).toBe(false)
  })
})

describe("members", () => {
  test("rend les membres du rôle, NotFound si le rôle n'existe pas", async () => {
    read.findMembers.mockResolvedValue([
      { id: "e1", firstName: "Leon", lastName: "Bad" },
    ])
    expect(await RolesServicesImpl.members("manager")).toEqual([
      { id: "e1", firstName: "Leon", lastName: "Bad" },
    ])
    await expect(RolesServicesImpl.members("absent")).rejects.toBeInstanceOf(
      NotFound
    )
  })
})

describe("create", () => {
  test("exige role:create", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("role:create")
    )
    await expect(
      RolesServicesImpl.create({ name: "Stagiaire", afterRoleId: "agent" })
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(write.createAtLevel).not.toHaveBeenCalled()
  })

  test("place le rôle juste sous celui indiqué, sans action", async () => {
    const item = await RolesServicesImpl.create({
      name: " Stagiaire ",
      afterRoleId: "manager",
    })
    expect(write.createAtLevel).toHaveBeenCalledWith(
      { name: "Stagiaire", level: 3 },
      []
    )
    expect(item).toMatchObject({
      id: "created",
      name: "Stagiaire",
      memberCount: 0,
    })
  })

  test("copie les actions d'un rôle, avec :read en plus", async () => {
    await RolesServicesImpl.create({
      name: "Stagiaire",
      afterRoleId: "agent",
      copyFromRoleId: "agent",
    })
    expect(write.createAtLevel).toHaveBeenCalledWith(
      { name: "Stagiaire", level: 4 },
      ["account:read", "client:read", "client:create"]
    )
  })

  test("copier l'Admin ne rapporte pas ses actions réservées au système", async () => {
    await RolesServicesImpl.create({
      name: "Double",
      afterRoleId: "agent",
      copyFromRoleId: "admin",
    })
    const permissions = write.createAtLevel.mock.calls[0][1]
    expect(permissions).not.toContain("import:run")
    expect(permissions).not.toContain("transaction-stats:populate")
    // `role:delete` n'est plus réservée : la copie l'emporte, une à une.
    expect(permissions).toContain("role:delete")
    expect(permissions).toContain("account:create")
  })

  test("copier un rôle garde son contrôle total, sans ses actions une à une", async () => {
    read.findPermissions.mockResolvedValue(["client:*"])
    await RolesServicesImpl.create({
      name: "Copie",
      afterRoleId: "agent",
      copyFromRoleId: "agent",
    })
    expect(write.createAtLevel).toHaveBeenCalledWith(
      { name: "Copie", level: 4 },
      ["client:*"]
    )
  })

  test("refuse un rôle placé au-dessus du sien", async () => {
    actAs(manager)
    await expect(
      RolesServicesImpl.create({ name: "Chef", afterRoleId: "patron" })
    ).rejects.toBeInstanceOf(Forbidden)
    // Juste sous le sien, en revanche, c'est permis.
    await RolesServicesImpl.create({ name: "Chef", afterRoleId: "manager" })
    expect(write.createAtLevel).toHaveBeenCalledTimes(1)
  })

  test("refuse de copier des actions qu'on ne possède pas", async () => {
    actAs(manager)
    await expect(
      RolesServicesImpl.create({
        name: "Copie",
        afterRoleId: "manager",
        copyFromRoleId: "patron",
      })
    ).rejects.toBeInstanceOf(Forbidden)
    expect(write.createAtLevel).not.toHaveBeenCalled()
  })

  test("Conflict si le nom est déjà pris", async () => {
    read.findByName.mockResolvedValue(rowOf(agent))
    await expect(
      RolesServicesImpl.create({ name: "Agent", afterRoleId: "agent" })
    ).rejects.toBeInstanceOf(Conflict)
  })

  test("NotFound si le rôle de référence n'existe pas", async () => {
    await expect(
      RolesServicesImpl.create({ name: "Stagiaire", afterRoleId: "absent" })
    ).rejects.toBeInstanceOf(NotFound)
  })

  test("ValidationError pour un nom vide", async () => {
    await expect(
      RolesServicesImpl.create({ name: "   ", afterRoleId: "agent" })
    ).rejects.toBeInstanceOf(ValidationError)
  })
})

describe("update", () => {
  test("renomme un rôle custom, sans toucher aux actions", async () => {
    const item = await RolesServicesImpl.update("agent", {
      name: "Agent senior",
    })
    expect(write.update).toHaveBeenCalledWith(
      "agent",
      { name: "Agent senior" },
      undefined
    )
    expect(item.name).toBe("Agent senior")
  })

  test("remplace les actions, avec :read de chaque ressource", async () => {
    actAs(admin)
    await RolesServicesImpl.update("agent", {
      permissions: ["client:update", "client:update"],
    })
    expect(write.update).toHaveBeenCalledWith("agent", {}, [
      "client:read",
      "client:update",
    ])
  })

  test("range `client:*` seul : ses actions n'ont pas de ligne, les futures sont couvertes", async () => {
    await RolesServicesImpl.update("agent", {
      permissions: ["client:*", "client:update", "account:read"],
    })
    expect(write.update).toHaveBeenCalledWith("agent", {}, [
      "account:read",
      "client:*",
    ])
  })

  test("un contrôle total qui emporterait une action du système est refusé, l'Admin compris", async () => {
    actAs(admin)
    await expect(
      RolesServicesImpl.update("agent", { permissions: ["audit-log:*"] })
    ).rejects.toBeInstanceOf(Forbidden)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("role:* s'accorde comme les autres contrôles totaux (il emporte role:delete)", async () => {
    actAs(admin)
    await RolesServicesImpl.update("agent", { permissions: ["role:*"] })
    expect(write.update).toHaveBeenCalledWith("agent", {}, ["role:*"])
  })

  test("on n'accorde un contrôle total que si l'on possède toutes les actions de la page", async () => {
    actAs(manager)
    // Le Manager n'a pas `client:update` : `client:*` l'accorderait.
    await expect(
      RolesServicesImpl.update("agent", { permissions: ["client:*"] })
    ).rejects.toBeInstanceOf(Forbidden)

    actAs({
      ...manager,
      permissions: [
        ...manager.permissions,
        "client:update",
        "client:update-documents",
        "client:update-death-status",
      ],
    })
    await RolesServicesImpl.update("agent", {
      permissions: ["client:*", "account:read"],
    })
    expect(write.update).toHaveBeenCalledWith("agent", {}, [
      "account:read",
      "client:*",
    ])
  })

  test("ValidationError pour un contrôle total d'une page inconnue", async () => {
    await expect(
      RolesServicesImpl.update("agent", {
        permissions: ["ghost:*" as Permission],
      })
    ).rejects.toBeInstanceOf(ValidationError)
  })

  test("ne passe pas le nom quand il ne change pas", async () => {
    await RolesServicesImpl.update("agent", { name: "Agent" })
    expect(read.findByName).not.toHaveBeenCalled()
    expect(write.update).toHaveBeenCalledWith("agent", {}, undefined)
  })

  test("Conflict si le nom appartient à un autre rôle", async () => {
    read.findByName.mockResolvedValue(rowOf(manager))
    await expect(
      RolesServicesImpl.update("agent", { name: "Manager" })
    ).rejects.toBeInstanceOf(Conflict)
  })

  test("le nom d'un rôle par défaut ne change pas, même par l'Admin", async () => {
    await expect(
      RolesServicesImpl.update("patron", { name: "Directeur" })
    ).rejects.toBeInstanceOf(Conflict)
    // Ses actions, en revanche, sont modifiables par l'Admin.
    await RolesServicesImpl.update("patron", { permissions: ["client:read"] })
    expect(write.update).toHaveBeenCalledWith("patron", {}, ["client:read"])
  })

  test("refuse un rôle de rang égal ou supérieur, et l'Admin", async () => {
    actAs(manager)
    for (const id of ["admin", "patron", "manager"]) {
      await expect(
        RolesServicesImpl.update(id, { name: "Autre" })
      ).rejects.toBeInstanceOf(Forbidden)
    }
    expect(write.update).not.toHaveBeenCalled()
  })

  test("on n'accorde que les actions qu'on possède", async () => {
    actAs(manager)
    await expect(
      RolesServicesImpl.update("agent", {
        permissions: ["client:read", "client:delete", "account:delete"],
      })
    ).rejects.toBeInstanceOf(Forbidden)
    await RolesServicesImpl.update("agent", {
      permissions: [
        "client:read",
        "client:create",
        "client:delete",
        "account:read",
      ],
    })
    expect(write.update).toHaveBeenCalledTimes(1)
  })

  test("on ne retire pas non plus une action qu'on ne possède pas", async () => {
    actAs(manager)
    // `account:read` est sur l'Agent, mais pas dans les droits du Manager.
    await expect(
      RolesServicesImpl.update("agent", {
        permissions: ["client:read", "client:create"],
      })
    ).rejects.toBeInstanceOf(Forbidden)
  })

  test("une action réservée au système ne se range dans aucun rôle, l'Admin compris", async () => {
    actAs(admin)
    await expect(
      RolesServicesImpl.update("agent", {
        permissions: ["client:read", "import:run" as Permission],
      })
    ).rejects.toBeInstanceOf(Forbidden)
  })

  test("role:delete se range dans un rôle, comme role:create et role:update", async () => {
    actAs(admin)
    await RolesServicesImpl.update("agent", {
      permissions: ["role:delete"],
    })
    expect(write.update).toHaveBeenCalledWith("agent", {}, [
      "role:read",
      "role:delete",
    ])
  })

  test("sans role:delete, on ne l'accorde pas : on n'accorde que ce que l'on possède", async () => {
    actAs(manager)
    await expect(
      RolesServicesImpl.update("agent", { permissions: ["role:delete"] })
    ).rejects.toBeInstanceOf(Forbidden)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("ValidationError sans aucune modification", async () => {
    await expect(RolesServicesImpl.update("agent", {})).rejects.toBeInstanceOf(
      ValidationError
    )
  })

  test("NotFound pour un rôle inconnu ou supprimé entre-temps", async () => {
    await expect(
      RolesServicesImpl.update("absent", { name: "X" })
    ).rejects.toBeInstanceOf(NotFound)
    write.update.mockResolvedValue(null)
    await expect(
      RolesServicesImpl.update("agent", { name: "X" })
    ).rejects.toBeInstanceOf(NotFound)
  })
})

describe("delete", () => {
  test("exige role:delete", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("role:delete")
    )
    await expect(RolesServicesImpl.delete("agent")).rejects.toBeInstanceOf(
      ForbiddenError
    )
    expect(accounts.requirePermission).toHaveBeenCalledWith("role:delete")
    expect(write.remove).not.toHaveBeenCalled()
  })

  test("supprime un rôle sans membre", async () => {
    await RolesServicesImpl.delete("agent")
    expect(write.remove).toHaveBeenCalledWith("agent")
  })

  test("refuse un rôle qui a encore des membres : aucune réaffectation, rien n'est supprimé", async () => {
    read.countMembersByRole.mockResolvedValue({ agent: 1 })
    await expect(RolesServicesImpl.delete("agent")).rejects.toThrow(
      "Ce rôle a encore 1 membre."
    )
    read.countMembersByRole.mockResolvedValue({ agent: 2 })
    await expect(RolesServicesImpl.delete("agent")).rejects.toBeInstanceOf(
      Conflict
    )
    await expect(RolesServicesImpl.delete("agent")).rejects.toThrow(
      "Ce rôle a encore 2 membres."
    )
    expect(write.remove).not.toHaveBeenCalled()
  })

  test("un rôle vidé de ses membres se supprime ensuite", async () => {
    read.countMembersByRole.mockResolvedValue({ agent: 2 })
    await expect(RolesServicesImpl.delete("agent")).rejects.toBeInstanceOf(
      Conflict
    )
    read.countMembersByRole.mockResolvedValue({})
    await RolesServicesImpl.delete("agent")
    expect(write.remove).toHaveBeenCalledWith("agent")
  })

  test("le rôle Admin ne se supprime pas, même par lui-même", async () => {
    await expect(RolesServicesImpl.delete("admin")).rejects.toBeInstanceOf(
      Forbidden
    )
    expect(write.remove).not.toHaveBeenCalled()
  })

  test("l'Admin peut supprimer un rôle par défaut sans membre", async () => {
    await RolesServicesImpl.delete("patron")
    expect(write.remove).toHaveBeenCalledWith("patron")
  })

  test("on ne supprime qu'un rôle de rang inférieur au sien", async () => {
    actAs(manager)
    await expect(RolesServicesImpl.delete("patron")).rejects.toBeInstanceOf(
      Forbidden
    )
    await expect(RolesServicesImpl.delete("manager")).rejects.toBeInstanceOf(
      Forbidden
    )
    expect(write.remove).not.toHaveBeenCalled()
    await RolesServicesImpl.delete("agent")
    expect(write.remove).toHaveBeenCalledWith("agent")
  })

  test("NotFound si le rôle a disparu entre-temps", async () => {
    write.remove.mockResolvedValue(false)
    await expect(RolesServicesImpl.delete("agent")).rejects.toBeInstanceOf(
      NotFound
    )
  })
})

describe("rôles par défaut", () => {
  // Un rôle par défaut sous le Patron et le Manager, comme l'Employé du seed.
  const employee: Role = {
    id: "employee",
    name: "Employé",
    level: 4,
    kind: "default",
    permissions: ["client:read"],
  }

  beforeEach(() => {
    const all = [...ROLES, employee]
    read.findAll.mockResolvedValue(all.map(rowOf))
    read.findById.mockImplementation(async (id) => {
      const role = all.find((candidate) => candidate.id === id)
      return role ? rowOf(role) : null
    })
    read.findPermissions.mockImplementation(
      async (id) => all.find((role) => role.id === id)?.permissions ?? []
    )
  })

  test("`editable` : un rôle par défaut de rang inférieur se gère comme les autres", async () => {
    actAs(manager)
    const items = await RolesServicesImpl.collections()
    expect(items.find((item) => item.id === "employee")?.editable).toBe(true)
    expect(items.find((item) => item.id === "patron")?.editable).toBe(false)
  })

  test("un porteur de role:update modifie ses actions", async () => {
    actAs(manager)
    await RolesServicesImpl.update("employee", {
      permissions: ["client:read", "client:create"],
    })
    expect(write.update).toHaveBeenCalledWith("employee", {}, [
      "client:read",
      "client:create",
    ])
  })

  test("mais pas son nom : le seed le retrouve par son nom", async () => {
    await expect(
      RolesServicesImpl.update("employee", { name: "Stagiaire" })
    ).rejects.toBeInstanceOf(Conflict)
    expect(write.update).not.toHaveBeenCalled()
  })

  test("un porteur de role:delete le supprime quand il n'a plus de membre", async () => {
    actAs(manager)
    read.countMembersByRole.mockResolvedValue({ employee: 1 })
    await expect(RolesServicesImpl.delete("employee")).rejects.toBeInstanceOf(
      Conflict
    )
    read.countMembersByRole.mockResolvedValue({})
    await RolesServicesImpl.delete("employee")
    expect(write.remove).toHaveBeenCalledWith("employee")
  })
})

describe("journal d'audit", () => {
  beforeEach(() => {
    actAs(admin, "emp-1")
  })

  test("création : la saisie (nom, rang de la page, permissions) et le rôle copié", async () => {
    read.findPermissions.mockImplementation(async (id) =>
      id === "created"
        ? ["client:*", "account:read"]
        : (ROLES.find((role) => role.id === id)?.permissions ?? [])
    )
    await RolesServicesImpl.create({
      name: "Stagiaire",
      afterRoleId: "manager",
      copyFromRoleId: "agent",
    })

    expect(audit.record).toHaveBeenCalledTimes(1)
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "emp-1",
      action: "role.created",
      targetId: "created",
      targetLabel: "Stagiaire",
      searchTerms: [],
      data: {
        // Le rang de la page : le niveau de la base (3) plus un.
        input: {
          name: "Stagiaire",
          rank: 4,
          permissions: [
            { id: "account:read", name: "account:read" },
            { id: "client:*", name: "client:*" },
          ],
        },
        context: { copiedFrom: "Agent" },
      },
    })
  })

  test("création sans copie : pas de contexte", async () => {
    await RolesServicesImpl.create({ name: "Stagiaire", afterRoleId: "agent" })
    const [event] = audit.record.mock.calls[0]
    expect(event.data).toEqual({ input: { name: "Stagiaire", rank: 5 } })
  })

  test("modification : les permissions ajoutées et retirées, rangées comme on les stocke", async () => {
    // L'Agent a `client:read`, `client:create`, `account:read` : on lui donne le contrôle total des clients et on lui retire `account:read`.
    read.findPermissions
      .mockResolvedValueOnce(agent.permissions)
      .mockResolvedValueOnce(["client:*"])
    await RolesServicesImpl.update("agent", {
      permissions: ["client:*"],
    })

    expect(audit.record).toHaveBeenCalledTimes(1)
    const [event] = audit.record.mock.calls[0]
    expect(event).toMatchObject({
      authorId: "emp-1",
      action: "role.updated",
      targetId: "agent",
      targetLabel: "Agent",
      searchTerms: [],
    })
    expect(event.data?.changes).toEqual([
      {
        field: "permissions",
        added: [{ id: "client:*", name: "client:*" }],
        removed: [
          { id: "account:read", name: "account:read" },
          { id: "client:read", name: "client:read" },
          { id: "client:create", name: "client:create" },
        ],
      },
    ])
  })

  test("renommage : l'ancien et le nouveau nom, l'ancien reste cherchable", async () => {
    await RolesServicesImpl.update("agent", { name: "Agent senior" })

    const [event] = audit.record.mock.calls[0]
    expect(event).toMatchObject({
      action: "role.updated",
      targetLabel: "Agent senior",
      searchTerms: ["Agent"],
    })
    expect(event.data?.changes).toEqual([
      { field: "name", from: "Agent", to: "Agent senior" },
    ])
  })

  test("aucune ligne quand rien ne change (même nom, mêmes permissions)", async () => {
    await RolesServicesImpl.update("agent", { name: "Agent" })
    await RolesServicesImpl.update("agent", {
      permissions: ["client:read", "client:create", "account:read"],
    })
    expect(write.update).toHaveBeenCalledTimes(2)
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("suppression : l'instantané du rôle supprimé", async () => {
    await RolesServicesImpl.delete("agent")

    expect(audit.record).toHaveBeenCalledTimes(1)
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "emp-1",
      action: "role.deleted",
      targetId: "agent",
      targetLabel: "Agent",
      searchTerms: [],
      data: {
        snapshot: {
          name: "Agent",
          rank: 4,
          permissions: [
            { id: "account:read", name: "account:read" },
            { id: "client:read", name: "client:read" },
            { id: "client:create", name: "client:create" },
          ],
        },
      },
    })
  })

  test("un rôle refusé faute d'être vide n'écrit rien dans le journal", async () => {
    read.countMembersByRole.mockResolvedValue({ agent: 2 })
    await expect(RolesServicesImpl.delete("agent")).rejects.toBeInstanceOf(
      Conflict
    )
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("un compte sans fiche employé : l'auteur est `null`", async () => {
    actAs(admin, null)
    await RolesServicesImpl.delete("agent")
    expect(audit.record.mock.calls[0][0].authorId).toBeNull()
  })

  test("rien n'est écrit quand l'action est refusée", async () => {
    actAs(manager, "emp-2")
    await expect(
      RolesServicesImpl.update("patron", { name: "Autre" })
    ).rejects.toBeInstanceOf(Forbidden)
    await expect(RolesServicesImpl.delete("patron")).rejects.toBeInstanceOf(
      Forbidden
    )
    write.remove.mockResolvedValue(false)
    actAs(admin, "emp-1")
    await expect(RolesServicesImpl.delete("agent")).rejects.toBeInstanceOf(
      NotFound
    )
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("une panne de préparation du journal ne fait pas échouer l'action", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    vi.spyOn(audit, "changes").mockImplementation(() => {
      throw new Error("boom")
    })
    const item = await RolesServicesImpl.update("agent", {
      name: "Agent senior",
    })
    expect(item.name).toBe("Agent senior")
    expect(audit.record).not.toHaveBeenCalled()
    expect(error).toHaveBeenCalled()
    error.mockRestore()
  })
})
