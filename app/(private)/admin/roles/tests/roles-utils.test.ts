// @vitest-environment node
import { describe, expect, test } from "vitest"

import type { RoleListItem } from "@/features/roles/dto/schema"
import type { Permission } from "@/features/roles/entities/permissions"
import {
  ALL_PERMISSIONS,
  grantablePermissions,
  SYSTEM_ONLY_PERMISSIONS,
} from "@/features/roles/entities/permissions"

import {
  countActions,
  countPages,
  countResource,
  describeChange,
  isImpliedByWildcard,
  isRequiredRead,
  normalizeDraft,
  permissionState,
  searchEntries,
  setPermissions,
  setResource,
  toChanges,
  togglePermission,
  toPositionOptions,
  toRankLabel,
  toRoleMeta,
  toSummary,
  withImpliedRead,
} from "../services/roles.utils"

// Les actions qu'un rôle peut accorder : tout le catalogue sauf ce que le système se réserve (`role:delete` n'en fait plus partie).
const GRANT_ALL = ALL_PERMISSIONS.filter(
  (p) => !SYSTEM_ONLY_PERMISSIONS.includes(p)
)
// Ce que peut accorder l'Admin : les actions, et le contrôle total de chaque page dont aucune action n'est réservée au système.
const GRANT_ALL_AND_FULL_CONTROL = grantablePermissions(ALL_PERMISSIONS)

function role(overrides: Partial<RoleListItem> = {}): RoleListItem {
  return {
    id: "manager",
    name: "Manager",
    level: 2,
    kind: "custom",
    permissions: ["client:read", "client:create"],
    memberCount: 2,
    editable: true,
    ...overrides,
  }
}

describe("libellés", () => {
  test("le rang affiché commence à 01 (le niveau commence à 0)", () => {
    expect(toRankLabel(0)).toBe("Rang 01")
    expect(toRankLabel(2)).toBe("Rang 03")
  })

  test("la ligne sous le nom d'un rôle", () => {
    expect(toRoleMeta(role())).toBe("2 membres · 2 actions")
    expect(
      toRoleMeta(role({ memberCount: 0, permissions: ["client:read"] }))
    ).toBe("Aucun membre · 1 action")
    expect(toRoleMeta(role({ kind: "system", memberCount: 1 }))).toBe(
      "Système · 1 membre"
    )
    expect(toRoleMeta(role({ kind: "default", memberCount: 0 }))).toBe(
      "Par défaut · aucun membre"
    )
  })
})

describe("withImpliedRead", () => {
  test("ajoute :read de chaque page touchée, dans l'ordre du catalogue", () => {
    expect(withImpliedRead(["client:delete", "account:suspend"])).toEqual([
      "account:read",
      "account:suspend",
      "client:read",
      "client:delete",
    ])
  })
})

describe("togglePermission", () => {
  test("cocher une action coche « Voir »", () => {
    expect(togglePermission([], "client:update", GRANT_ALL)).toEqual([
      "client:read",
      "client:update",
    ])
  })

  test("décocher retire l'action, mais pas « Voir » tant qu'une autre reste", () => {
    const current: Permission[] = ["client:read", "client:update"]
    expect(togglePermission(current, "client:update", GRANT_ALL)).toEqual([
      "client:read",
    ])
    expect(isRequiredRead(current, "client:read")).toBe(true)
    expect(togglePermission(current, "client:read", GRANT_ALL)).toEqual(current)
    expect(togglePermission(["client:read"], "client:read", GRANT_ALL)).toEqual(
      []
    )
  })

  test("une action hors de portée ne change pas", () => {
    expect(togglePermission([], "account:delete", ["client:read"])).toEqual([])
    expect(
      togglePermission(["account:delete"], "account:delete", ["client:read"])
    ).toEqual(["account:delete"])
  })
})

describe("contrôle total (`page:*`)", () => {
  const CLIENT_ACTIONS: Permission[] = [
    "client:read",
    "client:create",
    "client:update",
    "client:delete",
    "client:update-documents",
    "client:update-death-status",
  ]
  const WITHOUT_DELETE = CLIENT_ACTIONS.filter((p) => p !== "client:delete")

  test("l'Admin peut accorder le contrôle total de chaque page, `role:*` compris, sauf celles qui emportent une action du système", () => {
    expect(GRANT_ALL_AND_FULL_CONTROL).toContain("client:*")
    expect(GRANT_ALL_AND_FULL_CONTROL).toContain("role:*")
    expect(GRANT_ALL_AND_FULL_CONTROL).toContain("role:delete")
    expect(GRANT_ALL_AND_FULL_CONTROL).not.toContain("audit-log:*")
    expect(GRANT_ALL_AND_FULL_CONTROL).not.toContain("import:run")
    // Il manque `link:publish` : le contrôle total de `link` ne s'accorde pas.
    expect(
      grantablePermissions(["link:read", "link:create"]).includes("link:*")
    ).toBe(false)
  })

  test("cocher le contrôle total coche toutes les actions de la page", () => {
    expect(
      togglePermission([], "client:*", GRANT_ALL_AND_FULL_CONTROL)
    ).toEqual([...CLIENT_ACTIONS, "client:*"])
  })

  test("le décocher laisse les actions cochées, à retirer une à une", () => {
    const full: Permission[] = [...CLIENT_ACTIONS, "client:*"]
    const afterUncheck = togglePermission(
      full,
      "client:*",
      GRANT_ALL_AND_FULL_CONTROL
    )
    expect(afterUncheck).toEqual(CLIENT_ACTIONS)
    expect(
      togglePermission(
        afterUncheck,
        "client:delete",
        GRANT_ALL_AND_FULL_CONTROL
      )
    ).toEqual(WITHOUT_DELETE)
  })

  test("tant qu'il est coché, les actions de la page ne se changent pas une à une", () => {
    const full: Permission[] = [...CLIENT_ACTIONS, "client:*"]
    expect(isImpliedByWildcard(full, "client:delete")).toBe(true)
    expect(isImpliedByWildcard(full, "client:*")).toBe(false)
    expect(isImpliedByWildcard(full, "account:read")).toBe(false)
    expect(
      togglePermission(full, "client:delete", GRANT_ALL_AND_FULL_CONTROL)
    ).toEqual(full)
  })

  test("sans la clé dans `grantable`, il ne change pas", () => {
    expect(togglePermission([], "client:*", GRANT_ALL)).toEqual([])
  })

  test("effacer une page, ou une action, retire son contrôle total", () => {
    const full: Permission[] = [...CLIENT_ACTIONS, "client:*"]
    expect(
      setResource(full, "client", false, GRANT_ALL_AND_FULL_CONTROL)
    ).toEqual([])
    expect(
      setPermissions(full, ["client:delete"], false, GRANT_ALL_AND_FULL_CONTROL)
    ).toEqual(WITHOUT_DELETE)
  })

  test("`withImpliedRead` garde le contrôle total", () => {
    expect(withImpliedRead(["link:*"])).toEqual(["link:read", "link:*"])
  })

  test("il n'est pas une action de plus", () => {
    const full: Permission[] = [...CLIENT_ACTIONS, "client:*"]
    expect(countActions(full)).toBe(6)
    expect(countResource(full, "client")).toEqual({ granted: 6, total: 6 })
    expect(countPages(full).granted).toBe(1)
    const row = toSummary(full)
      .flatMap((section) => section.rows)
      .find((entry) => entry.page.resource === "client")
    expect(row?.fullControl).toBe(true)
    expect(
      toSummary(CLIENT_ACTIONS)
        .flatMap((section) => section.rows)
        .find((entry) => entry.page.resource === "client")?.fullControl
    ).toBe(false)
  })

  test("une seule modification dans la barre, pas une par action", () => {
    const saved = {
      name: "Manager",
      permissions: ["client:read"] as Permission[],
    }
    const changes = toChanges(saved, {
      permissions: [...CLIENT_ACTIONS, "client:*"],
    })
    expect(changes).toEqual([{ kind: "added", permission: "client:*" }])
    expect(describeChange("Manager", changes[0])).toBe(
      "Manager · Clients › Contrôle total ajouté"
    )
    // Décoché, il part seul : les actions restent cochées, rien d'autre ne change.
    expect(
      toChanges(
        { name: "Manager", permissions: [...CLIENT_ACTIONS, "client:*"] },
        { permissions: CLIENT_ACTIONS }
      )
    ).toEqual([{ kind: "removed", permission: "client:*" }])
    // Décoché puis une action retirée : les deux apparaissent.
    expect(
      toChanges(
        { name: "Manager", permissions: [...CLIENT_ACTIONS, "client:*"] },
        { permissions: WITHOUT_DELETE }
      )
    ).toEqual([
      { kind: "removed", permission: "client:delete" },
      { kind: "removed", permission: "client:*" },
    ])
  })

  test("la recherche ne propose que des actions, pas le contrôle total", () => {
    expect(
      searchEntries("contrôle total").map((entry) => entry.permission)
    ).toEqual([])
  })
})

describe("setPermissions / setResource", () => {
  test("cocher toute une page ajoute ses actions de portée", () => {
    expect(setResource([], "client", true, GRANT_ALL)).toEqual([
      "client:read",
      "client:create",
      "client:update",
      "client:delete",
      "client:update-documents",
      "client:update-death-status",
    ])
  })

  test("effacer une page laisse les actions hors de portée, et « Voir » avec elles", () => {
    const current: Permission[] = [
      "client:read",
      "client:create",
      "client:delete",
    ]
    const grantable: Permission[] = ["client:read", "client:create"]
    expect(setResource(current, "client", false, grantable)).toEqual([
      "client:read",
      "client:delete",
    ])
  })

  test("cocher des résultats de plusieurs pages", () => {
    expect(
      setPermissions(
        ["dashboard:read"],
        ["client:delete", "employee:delete", "import:run"],
        true,
        GRANT_ALL
      )
    ).toEqual([
      "client:read",
      "client:delete",
      "employee:read",
      "employee:delete",
      "dashboard:read",
    ])
  })
})

describe("comptes", () => {
  test("actions et pages cochées", () => {
    const permissions: Permission[] = ["client:read", "client:create"]
    expect(countResource(permissions, "client")).toEqual({
      granted: 2,
      total: 6,
    })
    expect(countPages(permissions).granted).toBe(1)
    expect(countPages(ALL_PERMISSIONS).granted).toBe(countPages([]).total)
  })

  test("le récapitulatif suit les sections du menu", () => {
    const summary = toSummary(["client:read", "role:read"])
    expect(summary.map((section) => section.label)).toEqual([
      "Tableau de bord",
      "Agence immobilière",
      "Gestion de l'entreprise",
      "Plugins",
      "Administration",
    ])
    const clients = summary
      .flatMap((section) => section.rows)
      .find((row) => row.page.resource === "client")
    expect(clients?.granted).toEqual(["client:read"])
    expect(clients?.total).toBe(6)
  })
})

describe("brouillon", () => {
  const saved = role()

  test("rien ne change : pas de brouillon", () => {
    expect(normalizeDraft(saved, undefined)).toBeUndefined()
    expect(
      normalizeDraft(saved, {
        name: " Manager ",
        permissions: ["client:create", "client:read"],
      })
    ).toBeUndefined()
  })

  test("garde ce qui change, le nom sans espaces en trop", () => {
    expect(
      normalizeDraft(saved, { name: " Chef ", permissions: ["client:read"] })
    ).toEqual({ name: "Chef", permissions: ["client:read"] })
  })

  test("liste les différences : le nom, puis les actions dans l'ordre du catalogue", () => {
    expect(
      toChanges(saved, {
        name: "Chef",
        permissions: ["client:read", "client:update"],
      })
    ).toEqual([
      { kind: "renamed", name: "Chef" },
      { kind: "removed", permission: "client:create" },
      { kind: "added", permission: "client:update" },
    ])
  })

  test("l'état d'une action par rapport à l'enregistré", () => {
    expect(
      permissionState(
        ["client:read"],
        ["client:read", "client:create"],
        "client:create"
      )
    ).toBe("added")
    expect(permissionState(["client:read"], [], "client:read")).toBe("removed")
    expect(
      permissionState(["client:read"], ["client:read"], "client:read")
    ).toBe(null)
  })

  test("décrit la première modification", () => {
    expect(
      describeChange("Manager", {
        kind: "removed",
        permission: "client:delete",
      })
    ).toBe("Manager · Clients › Supprimer retiré")
    expect(describeChange("Manager", { kind: "renamed", name: "Chef" })).toBe(
      "Manager · Nom modifié › Chef"
    )
  })
})

describe("recherche dans la liste en cascade", () => {
  test("« supprimer » trouve toutes les actions de suppression", () => {
    const found = searchEntries("supprimer").map((entry) => entry.permission)
    expect(found).toContain("client:delete")
    expect(found).toContain("employee:delete")
    expect(found.every((permission) => permission.endsWith(":delete"))).toBe(
      true
    )
  })

  test("sans tenir compte de la casse ni des accents, mot par mot", () => {
    const found = searchEntries("EMPLOYES supprimer").map((e) => e.permission)
    expect(found).toEqual(["employee:delete"])
    expect(searchEntries("   ")).toEqual([])
    expect(searchEntries("zzz")).toEqual([])
  })

  test("trouve aussi par la clé", () => {
    expect(searchEntries("client:create").map((e) => e.permission)).toEqual([
      "client:create",
    ])
  })
})

describe("fenêtre de création", () => {
  const roles = [
    role({ id: "admin", name: "Admin", level: 0, kind: "system" }),
    role({ id: "patron", name: "Patron", level: 1, kind: "default" }),
    role({ id: "manager", name: "Manager", level: 2 }),
    role({ id: "agent", name: "Agent", level: 3 }),
  ]

  test("on ne propose que des places sous son propre rang", () => {
    expect(toPositionOptions(roles, 2).map((o) => o.value)).toEqual([
      "manager",
      "agent",
    ])
    expect(toPositionOptions(roles, 0)).toHaveLength(4)
    expect(toPositionOptions(roles, 2)[1].label).toBe(
      "Rang 05 — juste sous « Agent »"
    )
  })
})
