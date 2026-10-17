// @vitest-environment node
import { describe, expect, test } from "vitest"

import { DASHBOARD_ROUTES } from "@/lib/routes"

import {
  filterNavSections,
  findActiveGroup,
  getPageTitle,
  isActiveHref,
  isNavGroup,
  NAV_SECTIONS,
} from "../services/navigation"

const labels = (sections: ReturnType<typeof filterNavSections>) =>
  sections
    .flat()
    .flatMap((item) =>
      isNavGroup(item)
        ? [item.label, ...item.children.map((child) => child.label)]
        : [item.label]
    )

describe("isActiveHref", () => {
  test("le tableau de bord n'est actif que sur lui-même", () => {
    expect(isActiveHref("/dashboard", DASHBOARD_ROUTES.home)).toBe(true)
    expect(isActiveHref("/dashboard/biens", DASHBOARD_ROUTES.home)).toBe(false)
  })

  test("une page reste active sur ses sous-pages", () => {
    expect(
      isActiveHref("/dashboard/biens/42", DASHBOARD_ROUTES.properties)
    ).toBe(true)
  })

  test("un préfixe commun ne suffit pas", () => {
    expect(
      isActiveHref("/dashboard/biens-exception", DASHBOARD_ROUTES.properties)
    ).toBe(false)
  })
})

describe("filterNavSections", () => {
  test("sans permission, les liens protégés disparaissent", () => {
    const visible = labels(filterNavSections(NAV_SECTIONS, []))
    expect(visible).not.toContain("Employés")
    expect(visible).not.toContain("Comptes")
    expect(visible).not.toContain("Rôles & permissions")
    expect(visible).toContain("Journal d'audit")
  })

  test("avec la permission, le lien est affiché", () => {
    const visible = labels(filterNavSections(NAV_SECTIONS, ["account:read"]))
    expect(visible).toContain("Comptes")
    expect(visible).not.toContain("Rôles & permissions")
  })

  test("un groupe dont tous les liens sont masqués disparaît", () => {
    const sections = [
      [
        {
          label: "Administration",
          icon: NAV_SECTIONS[1][1].icon,
          children: [
            {
              label: "Comptes",
              href: DASHBOARD_ROUTES.accounts,
              permission: "account:read" as const,
            },
          ],
        },
      ],
    ]
    expect(filterNavSections(sections, [])).toEqual([])
  })
})

describe("findActiveGroup", () => {
  test("renvoie le groupe de la page courante", () => {
    expect(findActiveGroup(NAV_SECTIONS, "/dashboard/galerie")).toBe(
      "Agence Immobilière"
    )
    expect(findActiveGroup(NAV_SECTIONS, "/dashboard/roles")).toBe(
      "Administration"
    )
  })

  test("aucun groupe pour une page de premier niveau", () => {
    expect(findActiveGroup(NAV_SECTIONS, "/dashboard/trombinoscope")).toBeNull()
  })
})

describe("getPageTitle", () => {
  test.each([
    ["/dashboard", "Tableau de bord"],
    ["/dashboard/biens-exception", "Biens d'exception"],
    ["/dashboard/locations-ventes", "Locations - Ventes"],
    ["/dashboard/profil", "Mon profil"],
    ["/dashboard/inconnu", "Tableau de bord"],
  ])("%s → %s", (pathname, title) => {
    expect(getPageTitle(pathname)).toBe(title)
  })
})
