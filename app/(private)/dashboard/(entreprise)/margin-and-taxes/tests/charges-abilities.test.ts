// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { AccountsServicesImpl } from "@/features/accounts/services"
import {
  expandPermissions,
  type Permission,
} from "@/features/roles/entities/permissions"

import { getChargesAbilities } from "../services/charges.abilities"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requireUser: vi.fn() },
}))
// Les droits se jugent sur la liste dépliée du rôle : seule la base est à l'écart.
vi.mock("@/features/roles/repositories/read", () => ({
  RolesReadRepositoriesImpl: {},
}))
vi.mock("@/features/roles/repositories/write", () => ({
  RolesWriteRepositoriesImpl: {},
}))

const accounts = vi.mocked(AccountsServicesImpl)

// Comme `AccountsServicesImpl.requireUser` : le rôle porte ses permissions **dépliées** (un contrôle total
// `zone:*` y devient `zone:read`, `zone:create`, `zone:update`, `zone:delete`).
function actAs(stored: Permission[]) {
  accounts.requireUser.mockResolvedValue({
    role: { permissions: expandPermissions(stored) },
  } as never)
}

const FULL = {
  canRead: true,
  canCreate: true,
  canUpdate: true,
  canDelete: true,
}
const NONE = {
  canRead: false,
  canCreate: false,
  canUpdate: false,
  canDelete: false,
}

beforeEach(() => vi.resetAllMocks())

describe("getChargesAbilities", () => {
  test("le Patron (contrôle total de la page) : lire, ajouter, modifier et supprimer, sur les marges, les taxes et les secteurs", async () => {
    actAs(["transaction-type:*", "tax:*", "zone:*"])
    expect(await getChargesAbilities()).toEqual({
      margin: FULL,
      tax: FULL,
      zone: FULL,
    })
  })

  test("un Patron créé avant les secteurs, sans ligne `zone` : pas d'onglet tant que le seed ne l'a pas complété", async () => {
    actAs(["transaction-type:*", "tax:*"])
    expect(await getChargesAbilities()).toMatchObject({
      margin: FULL,
      tax: FULL,
      zone: NONE,
    })
  })

  test("chaque action de secteur a son droit : une action retirée masque son bouton, pas les autres", async () => {
    actAs(["zone:read", "zone:create", "zone:update"])
    expect((await getChargesAbilities()).zone).toEqual({
      canRead: true,
      canCreate: true,
      canUpdate: true,
      canDelete: false,
    })
  })

  test("les droits des secteurs sont indépendants de ceux des marges et des taxes", async () => {
    actAs(["zone:read"])
    expect(await getChargesAbilities()).toMatchObject({
      margin: NONE,
      tax: NONE,
      zone: { ...NONE, canRead: true },
    })
  })

  test("un rôle sans rôle (compte sans grade) : aucun droit", async () => {
    accounts.requireUser.mockResolvedValue({ role: null } as never)
    expect(await getChargesAbilities()).toEqual({
      margin: NONE,
      tax: NONE,
      zone: NONE,
    })
  })
})
