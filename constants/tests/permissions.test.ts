// @vitest-environment node
import { describe, expect, test } from "vitest"

import {
  ALL_PERMISSIONS,
  PERMISSION_CATALOG,
  type Resource,
} from "@/features/roles/entities/permissions"

import {
  actionLabel,
  PERMISSION_PAGES,
  permissionsOf,
  resourceOf,
} from "../permissions"

describe("catalogue des actions vu par l'interface", () => {
  test("chaque ressource du catalogue a exactement une page", () => {
    const resources = Object.keys(PERMISSION_CATALOG) as Resource[]
    const listed = PERMISSION_PAGES.map((page) => page.resource)
    expect([...listed].sort()).toEqual([...resources].sort())
  })

  test("chaque action a un libellé lisible", () => {
    for (const permission of ALL_PERMISSIONS) {
      const label = actionLabel(permission)
      expect(label.trim()).not.toBe("")
      // Le repli sur la clé brute (`reset-password`) signale un libellé oublié.
      expect(label).not.toBe(permission.split(":")[1])
    }
  })

  test("`read` est toujours la première action d'une page", () => {
    for (const page of PERMISSION_PAGES) {
      expect(permissionsOf(page.resource)[0]).toBe(`${page.resource}:read`)
    }
  })

  test("les actions d'une ressource sont celles du catalogue", () => {
    for (const permission of ALL_PERMISSIONS) {
      expect(permissionsOf(resourceOf(permission))).toContain(permission)
    }
  })

  test("un libellé propre à une page l'emporte sur celui de l'action", () => {
    expect(actionLabel("account:create")).toBe("Créer")
    expect(actionLabel("client:create")).toBe("Ajouter")
  })
})
