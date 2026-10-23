import { describe, expect, test } from "vitest"

import {
  canManageLink,
  canSelectLink,
  isInsecureUrl,
  toCountLabel,
  toDisplayUrl,
  toHost,
  toLinkHref,
} from "../services/links.utils"
import type { LinkAbilities } from "../types/link"

const NONE: LinkAbilities = {
  canCreate: false,
  canUpdate: false,
  canDelete: false,
  canPublish: false,
  isSystem: false,
}
const EMPLOYEE: LinkAbilities = {
  canCreate: true,
  canUpdate: true,
  canDelete: true,
  canPublish: false,
  isSystem: false,
}
const DIRECTION: LinkAbilities = { ...EMPLOYEE, canPublish: true }
const SYSTEM: LinkAbilities = { ...DIRECTION, isSystem: true }

describe("toDisplayUrl", () => {
  test("retire le protocole et la barre finale", () => {
    expect(toDisplayUrl("https://docs.dynasty8.fr/procedures")).toBe(
      "docs.dynasty8.fr/procedures"
    )
    expect(toDisplayUrl("http://calc.lsbank.us/")).toBe("calc.lsbank.us")
  })

  test("garde le chemin, la query et l'ancre", () => {
    expect(toDisplayUrl("https://a.fr/p?x=1#y")).toBe("a.fr/p?x=1#y")
  })
})

describe("toHost", () => {
  test("rend le domaine, avec son port", () => {
    expect(toHost("https://discord.gg/dynasty8")).toBe("discord.gg")
    expect(toHost("https://a.fr:8443/x")).toBe("a.fr:8443")
  })

  test("une adresse illisible reste telle quelle", () => {
    expect(toHost("pas une adresse")).toBe("pas une adresse")
  })
})

describe("isInsecureUrl", () => {
  test("seul https:// est sûr", () => {
    expect(isInsecureUrl("https://a.fr")).toBe(false)
    expect(isInsecureUrl("HTTPS://a.fr")).toBe(false)
    expect(isInsecureUrl("http://a.fr")).toBe(true)
  })

  test("une page de l'application n'est pas une adresse non sécurisée", () => {
    expect(isInsecureUrl("/properties")).toBe(false)
  })
})

describe("toLinkHref", () => {
  test("une adresse web mène au navigateur intégré", () => {
    expect(
      toLinkHref({ id: "abc", url: "https://docs.dynasty8.fr/procedures" })
    ).toBe("/liens-utiles/abc")
  })

  test("une page de l'application s'ouvre directement, query et ancre comprises", () => {
    expect(
      toLinkHref({
        id: "abc",
        url: "/properties?category=Appartement&order=desc&limit=25#haut",
      })
    ).toBe("/properties?category=Appartement&order=desc&limit=25#haut")
  })
})

describe("toCountLabel", () => {
  test("singulier à 1, pluriel sinon", () => {
    expect(toCountLabel(0)).toBe("0 liens")
    expect(toCountLabel(1)).toBe("1 lien")
    expect(toCountLabel(9)).toBe("9 liens")
  })
})

describe("canManageLink", () => {
  const personal = { isPublic: false }
  const agency = { isPublic: true }

  test("un lien personnel : il suffit du droit d'agir", () => {
    expect(canManageLink(personal, EMPLOYEE, "update")).toBe(true)
    expect(canManageLink(personal, EMPLOYEE, "delete")).toBe(true)
    expect(canManageLink(personal, NONE, "update")).toBe(false)
  })

  test("un lien public demande aussi de pouvoir publier", () => {
    expect(canManageLink(agency, EMPLOYEE, "update")).toBe(false)
    expect(canManageLink(agency, EMPLOYEE, "delete")).toBe(false)
    expect(canManageLink(agency, DIRECTION, "update")).toBe(true)
    expect(canManageLink(agency, DIRECTION, "delete")).toBe(true)
  })

  test("publier sans pouvoir agir ne suffit pas", () => {
    const publishOnly = { ...NONE, canPublish: true }
    expect(canManageLink(agency, publishOnly, "update")).toBe(false)
  })
})

describe("canSelectLink", () => {
  const personal = { isPublic: false, isMine: true }
  const mine = { isPublic: true, isMine: true }
  const others = { isPublic: true, isMine: false }

  test("un lien personnel se coche toujours", () => {
    expect(canSelectLink(personal, EMPLOYEE)).toBe(true)
    expect(canSelectLink(personal, DIRECTION)).toBe(true)
  })

  test("un lien de l'agence : son auteur le coche, avec link:publish", () => {
    expect(canSelectLink(mine, DIRECTION)).toBe(true)
    expect(canSelectLink(mine, EMPLOYEE)).toBe(false)
  })

  test("un lien de l'agence d'un autre : la direction ne le coche pas", () => {
    expect(canSelectLink(others, DIRECTION)).toBe(false)
    expect(canSelectLink(others, EMPLOYEE)).toBe(false)
  })

  test("un Admin (rôle système) coche tous les liens de l'agence", () => {
    expect(canSelectLink(others, SYSTEM)).toBe(true)
    expect(canSelectLink(mine, SYSTEM)).toBe(true)
  })

  test("« système » sans link:publish ne suffit pas", () => {
    expect(canSelectLink(others, { ...SYSTEM, canPublish: false })).toBe(false)
  })
})
