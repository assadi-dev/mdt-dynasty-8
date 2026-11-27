// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { AccountsServicesImpl } from "@/features/accounts/services"
import type { Permission } from "@/features/roles/entities/permissions"

import {
  getAvailablePropertyAbilities,
  getPropertyAbilities,
} from "../services/properties.abilities"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requireUser: vi.fn() },
}))
// Les repositories des rôles touchent `@/db` : on les isole.
vi.mock("@/features/roles/repositories/read", () => ({
  RolesReadRepositoriesImpl: {},
}))
vi.mock("@/features/roles/repositories/write", () => ({
  RolesWriteRepositoriesImpl: {},
}))
// Le service des rôles écrit au journal, dont les repositories chargent `@/db` : on l'isole aussi.
vi.mock("@/features/audit/services", () => ({ AuditServicesImpl: {} }))

const accounts = vi.mocked(AccountsServicesImpl)

function grant(...permissions: Permission[]) {
  accounts.requireUser.mockResolvedValue({
    role: { permissions },
  } as never)
}

beforeEach(() => vi.resetAllMocks())

describe("l'interrupteur « Disponible »", () => {
  test.each([
    ["property:update-availability"],
    ["available-properties:update-availability"],
  ] as const)(
    "%s suffit, sur la page Biens comme sur la page Biens disponibles",
    async (permission) => {
      grant(permission)
      expect((await getPropertyAbilities()).canUpdateAvailability).toBe(true)
      expect(
        (await getAvailablePropertyAbilities()).canUpdateAvailability
      ).toBe(true)
    }
  )

  test("sans l'une ni l'autre, il n'est proposé nulle part", async () => {
    grant("property:read", "property:update", "available-properties:read")
    expect((await getPropertyAbilities()).canUpdateAvailability).toBe(false)
    expect((await getAvailablePropertyAbilities()).canUpdateAvailability).toBe(
      false
    )
  })
})

describe("la page Biens disponibles", () => {
  test("ne propose jamais d'ajout, de modification ni de suppression, même avec tous les droits des Biens", async () => {
    grant(
      "property:create",
      "property:update",
      "property:delete",
      "property:update-availability"
    )
    expect(await getAvailablePropertyAbilities()).toEqual({
      canCreate: false,
      canUpdate: false,
      canDelete: false,
      canUpdateAvailability: true,
    })
  })

  test("la page Biens garde ses droits propres", async () => {
    grant("property:create", "property:update", "property:delete")
    expect(await getPropertyAbilities()).toEqual({
      canCreate: true,
      canUpdate: true,
      canDelete: true,
      canUpdateAvailability: false,
    })
  })
})
