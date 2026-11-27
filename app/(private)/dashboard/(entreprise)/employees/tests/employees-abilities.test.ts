// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import type { CurrentUser } from "@/features/accounts/dto/schema"
import { AccountsServicesImpl } from "@/features/accounts/services"
import {
  expandPermissions,
  type Permission,
} from "@/features/roles/entities/permissions"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requireUser: vi.fn() },
}))
// Les repositories des rôles touchent `@/db` : on les isole ; `hasPermission` (pur) reste le vrai.
vi.mock("@/features/roles/repositories/read", () => ({
  RolesReadRepositoriesImpl: {},
}))
vi.mock("@/features/roles/repositories/write", () => ({
  RolesWriteRepositoriesImpl: {},
}))
// Le service des rôles écrit au journal, dont les repositories chargent `@/db` : on l'isole aussi.
vi.mock("@/features/audit/services", () => ({ AuditServicesImpl: {} }))

import { getEmployeeAbilities } from "../services/employees.abilities"

const accounts = vi.mocked(AccountsServicesImpl)

const userWith = (
  permissions: Permission[],
  kind: "system" | "default" | "custom" = "custom"
): CurrentUser => ({
  id: "user-id",
  name: "Marc Dupont",
  email: "marc.dupont@dynasty8.us",
  employeeId: "employee-id",
  role: { id: "role-id", name: "Rôle", level: 3, kind, permissions },
})

const photoAbility = async (user: CurrentUser) => {
  accounts.requireUser.mockResolvedValue(user)
  return (await getEmployeeAbilities()).canChangePhoto
}

beforeEach(() => vi.resetAllMocks())

describe("getEmployeeAbilities — « Changer la photo » (`canChangePhoto`)", () => {
  test("`employee:update-photo` suffit", async () => {
    expect(await photoAbility(userWith(["employee:update-photo"]))).toBe(true)
  })

  test("`employee:*` (contrôle total) la porte aussi : déplié à la lecture du rôle, il contient `employee:update-photo`", async () => {
    // Le rôle stocke `employee:*` ; le service de rôles le déplie avant qu'il n'arrive dans la session.
    const granted = expandPermissions(["employee:*"])
    expect(granted).toContain("employee:update-photo")
    expect(await photoAbility(userWith(granted))).toBe(true)
  })

  test("le rôle système l'a, même si sa liste de permissions ne la nomme pas", async () => {
    expect(await photoAbility(userWith([], "system"))).toBe(true)
  })

  test("les autres droits sur les employés ne la donnent pas : lire, modifier la fiche, supprimer", async () => {
    for (const permission of [
      "employee:read",
      "employee:update",
      "employee:create",
      "employee:delete",
    ] as const) {
      expect(await photoAbility(userWith([permission]))).toBe(false)
    }
  })

  test("sans rôle ou sans permission : non", async () => {
    expect(await photoAbility(userWith([]))).toBe(false)
    expect(await photoAbility({ ...userWith([]), role: null })).toBe(false)
  })

  test("elle ne dépend pas des autres droits de la page, et ne les accorde pas", async () => {
    accounts.requireUser.mockResolvedValue(userWith(["employee:update-photo"]))
    expect(await getEmployeeAbilities()).toMatchObject({
      canChangePhoto: true,
      canUpdate: false,
      canDelete: false,
      canCreate: false,
    })
  })
})

describe("getEmployeeAbilities — « Affecter à un secteur » (`canAssignZone`)", () => {
  const assignAbility = async (user: CurrentUser) => {
    accounts.requireUser.mockResolvedValue(user)
    return (await getEmployeeAbilities()).canAssignZone
  }

  test("modifier les fiches ET lire les secteurs", async () => {
    expect(
      await assignAbility(userWith(["employee:update", "zone:read"]))
    ).toBe(true)
  })

  test("sans lire les secteurs, le choix ne pourrait pas se charger : l'action n'est pas proposée", async () => {
    expect(await assignAbility(userWith(["employee:update"]))).toBe(false)
  })

  test("lire les secteurs sans pouvoir modifier les fiches ne suffit pas", async () => {
    expect(await assignAbility(userWith(["employee:read", "zone:read"]))).toBe(
      false
    )
  })

  test("`employee:*` et `zone:*` (le Patron), dépliés à la lecture du rôle, la donnent", async () => {
    const granted = expandPermissions(["employee:*", "zone:*"])
    expect(await assignAbility(userWith(granted))).toBe(true)
  })
})
