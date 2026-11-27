// @vitest-environment node
import { describe, expect, test } from "vitest"

import { APP_PAGES } from "@/core/page-and-routes"

import {
  filterNavSections,
  findActiveGroup,
  getBreadcrumb,
  getPageTitle,
  isActiveHref,
  isNavGroup,
  NAV_SECTIONS,
} from "../services/navigation"
import type { NavSection } from "../types/navigation"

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
    const { path } = APP_PAGES.dashboard
    expect(isActiveHref(path, path)).toBe(true)
    expect(isActiveHref(APP_PAGES.manageProperties.path, path)).toBe(false)
  })

  test("une page reste active sur ses sous-pages", () => {
    const { path } = APP_PAGES.manageProperties
    expect(isActiveHref(`${path}/42`, path)).toBe(true)
  })

  test("un préfixe commun ne suffit pas", () => {
    const { path } = APP_PAGES.manageProperties
    expect(isActiveHref(`${path}-exception`, path)).toBe(false)
  })
})

describe("filterNavSections", () => {
  test("sans permission, les liens protégés disparaissent", () => {
    const visible = labels(filterNavSections(NAV_SECTIONS, []))
    expect(visible).not.toContain(APP_PAGES.employees.label)
    expect(visible).not.toContain(APP_PAGES.accounts.label)
    expect(visible).not.toContain(APP_PAGES.roles.label)
    expect(visible).not.toContain(APP_PAGES.audit.label)
    expect(visible).toContain(APP_PAGES.trombinoscope.label)
  })

  test("le « Journal d'audit » demande `audit-log:read-all`, pas la seule lecture de ses actions", () => {
    const audit = APP_PAGES.audit.label
    expect(
      labels(filterNavSections(NAV_SECTIONS, ["audit-log:read"]))
    ).not.toContain(audit)
    expect(
      labels(filterNavSections(NAV_SECTIONS, ["audit-log:read-all"]))
    ).toContain(audit)
  })

  test("« Biens » (Gestion de l'entreprise) demande `manage-property:read`", () => {
    const biens = APP_PAGES.manageProperties.label
    // Ni sans permission, ni avec la seule lecture du catalogue des biens.
    expect(labels(filterNavSections(NAV_SECTIONS, []))).not.toContain(biens)
    expect(
      labels(filterNavSections(NAV_SECTIONS, ["property:read"]))
    ).not.toContain(biens)
    expect(
      labels(filterNavSections(NAV_SECTIONS, ["manage-property:read"]))
    ).toContain(biens)
  })

  test("avec la permission, le lien est affiché", () => {
    const visible = labels(filterNavSections(NAV_SECTIONS, ["account:read"]))
    expect(visible).toContain(APP_PAGES.accounts.label)
    expect(visible).not.toContain(APP_PAGES.roles.label)
  })

  test("un groupe dont tous les liens sont masqués disparaît", () => {
    const sections: NavSection[] = [
      [
        {
          label: "Administration",
          icon: NAV_SECTIONS[1][1].icon,
          children: [
            {
              label: APP_PAGES.accounts.label,
              href: APP_PAGES.accounts.path,
              permission: "account:read",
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
    expect(findActiveGroup(NAV_SECTIONS, APP_PAGES.clients.path)).toBe(
      "Agence Immobilière"
    )
    expect(findActiveGroup(NAV_SECTIONS, APP_PAGES.manageCatalog.path)).toBe(
      "Gestion de l'entreprise"
    )
    expect(findActiveGroup(NAV_SECTIONS, APP_PAGES.roles.path)).toBe(
      "Administration"
    )
  })

  test("aucun groupe pour une page de premier niveau", () => {
    expect(
      findActiveGroup(NAV_SECTIONS, APP_PAGES.trombinoscope.path)
    ).toBeNull()
  })
})

describe("getBreadcrumb", () => {
  test("une page de groupe est précédée du groupe, sans lien", () => {
    expect(getBreadcrumb(APP_PAGES.manageCatalog.path)).toEqual([
      { label: "Gestion de l'entreprise" },
      { label: APP_PAGES.manageCatalog.label },
    ])
  })

  test("une page de premier niveau est rattachée au tableau de bord", () => {
    expect(getBreadcrumb(APP_PAGES.trombinoscope.path)).toEqual([
      { label: APP_PAGES.dashboard.label, href: APP_PAGES.dashboard.path },
      { label: APP_PAGES.trombinoscope.label },
    ])
  })

  test("le profil est sous « Compte »", () => {
    expect(getBreadcrumb(APP_PAGES.profile.path)).toEqual([
      { label: "Compte" },
      { label: APP_PAGES.profile.label },
    ])
  })

  test("le tableau de bord et une route inconnue n'ont qu'un niveau", () => {
    const home = [{ label: APP_PAGES.dashboard.label }]
    expect(getBreadcrumb(APP_PAGES.dashboard.path)).toEqual(home)
    expect(getBreadcrumb("/inconnue")).toEqual(home)
  })

  test("une sous-page garde le fil de sa page parente", () => {
    expect(getBreadcrumb(APP_PAGES.client("42").path)).toEqual([
      { label: "Agence Immobilière" },
      { label: APP_PAGES.clients.label },
    ])
  })
})

describe("getBreadcrumb avec un en-tête de page", () => {
  const header = {
    title: "Malick Drake",
    subtitle: "Fiche client",
    parentHref: APP_PAGES.clients.path,
  }
  const path = APP_PAGES.client("42").path

  test("la page de la route devient le niveau parent, cliquable, puis le titre", () => {
    expect(getBreadcrumb(path, header)).toEqual([
      { label: "Agence Immobilière" },
      { label: APP_PAGES.clients.label, href: APP_PAGES.clients.path },
      { label: "Malick Drake" },
    ])
  })

  test("sans parentHref, le parent garde son lien d'origine (aucun ici)", () => {
    expect(getBreadcrumb(path, { title: "Malick Drake" })).toEqual([
      { label: "Agence Immobilière" },
      { label: APP_PAGES.clients.label, href: undefined },
      { label: "Malick Drake" },
    ])
  })

  test("sans en-tête (ou null), le fil de la route seule", () => {
    expect(getBreadcrumb(path, null)).toEqual(getBreadcrumb(path))
  })

  test("une route inconnue : le titre de l'en-tête suit le tableau de bord", () => {
    expect(getBreadcrumb("/inconnue", header).at(-1)).toEqual({
      label: "Malick Drake",
    })
  })
})

describe("getPageTitle avec un en-tête de page", () => {
  test("le titre de l'en-tête l'emporte sur celui de la route", () => {
    expect(
      getPageTitle(APP_PAGES.client("42").path, { title: "Malick Drake" })
    ).toBe("Malick Drake")
  })
})

describe("getPageTitle", () => {
  test.each([
    [APP_PAGES.dashboard.path, APP_PAGES.dashboard.label],
    [
      APP_PAGES.managePropertyExceptions.path,
      APP_PAGES.managePropertyExceptions.label,
    ],
    [APP_PAGES.transactions.path, APP_PAGES.transactions.label],
    [APP_PAGES.profile.path, APP_PAGES.profile.label],
    ["/inconnue", APP_PAGES.dashboard.label],
  ])("%s → %s", (pathname, title) => {
    expect(getPageTitle(pathname)).toBe(title)
  })
})
