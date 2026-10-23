import { describe, expect, test } from "vitest"

import {
  DELETE_MANY_LINKS_MAX,
  isInternalPath,
  isPublicWebUrl,
  LINK_DESCRIPTION_MAX_LENGTH,
} from "../dto/schema"
import { linksValidator } from "../dto/validator"

const valid = {
  title: "Procédures de l'agence",
  description: "Vente, location, remise des clés : les étapes",
  url: "https://docs.dynasty8.fr/procedures",
}

describe("linksValidator.validateCreate", () => {
  test("accepte un lien complet, et le rend personnel par défaut", () => {
    const result = linksValidator.validateCreate(valid)
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ ...valid, isPublic: false })
  })

  test("la description est facultative", () => {
    const result = linksValidator.validateCreate({
      title: valid.title,
      url: valid.url,
    })
    expect(result.data?.description).toBe("")
  })

  test("le titre et l'adresse sont obligatoires", () => {
    const result = linksValidator.validateCreate({ title: " ", url: "" })
    expect(result.success).toBe(false)
    const fields = result.error?.issues.map((issue) => issue.path[0])
    expect(fields).toEqual(expect.arrayContaining(["title", "url"]))
  })

  test(`refuse une description de plus de ${LINK_DESCRIPTION_MAX_LENGTH} caractères`, () => {
    const result = linksValidator.validateCreate({
      ...valid,
      description: "x".repeat(LINK_DESCRIPTION_MAX_LENGTH + 1),
    })
    expect(result.success).toBe(false)
  })

  test("accepte une adresse en http://, que le navigateur intégré refusera", () => {
    const result = linksValidator.validateCreate({
      ...valid,
      url: "http://calc.lsbank.us",
    })
    expect(result.success).toBe(true)
  })

  test.each([
    "docs.dynasty8.fr",
    "ftp://docs.dynasty8.fr",
    "javascript:alert(1)",
    "https://localhost:3000",
    "https://192.168.1.10/admin",
    "https://minio.internal/bucket",
  ])("refuse l'adresse %s", (url) => {
    expect(linksValidator.validateCreate({ ...valid, url }).success).toBe(false)
  })
})

describe("linksValidator.validateUpdate", () => {
  test("accepte un seul champ", () => {
    expect(linksValidator.validateUpdate({ title: "Règlement" }).success).toBe(
      true
    )
  })

  test("refuse une modification vide", () => {
    expect(linksValidator.validateUpdate({}).success).toBe(false)
  })
})

describe("isPublicWebUrl", () => {
  test("ne laisse passer que des adresses publiques", () => {
    expect(isPublicWebUrl("https://discord.gg/dynasty8")).toBe(true)
    expect(isPublicWebUrl("http://127.0.0.1:5432")).toBe(false)
    expect(isPublicWebUrl("https://intranet.local")).toBe(false)
  })
})

describe("linksValidator.validateList — filtre isPublic", () => {
  test("absent : pas de filtre", () => {
    expect(linksValidator.validateList({}).data?.isPublic).toBeUndefined()
  })

  test.each([
    ["true", true],
    ["false", false],
    [true, true],
    [false, false],
  ])(
    "lit %s comme %s (texte de query string ou valeur typée)",
    (value, expected) => {
      expect(
        linksValidator.validateList({ isPublic: value }).data?.isPublic
      ).toBe(expected)
    }
  )

  test("refuse une autre valeur", () => {
    expect(linksValidator.validateList({ isPublic: "peut-être" }).success).toBe(
      false
    )
  })
})

describe("linksValidator.validateDeleteMany", () => {
  test("accepte des ids, sans doublon", () => {
    const result = linksValidator.validateDeleteMany({ ids: ["a", "b", "a"] })
    expect(result.data).toEqual({ ids: ["a", "b"] })
  })

  test("refuse une sélection vide", () => {
    expect(linksValidator.validateDeleteMany({ ids: [] }).success).toBe(false)
  })

  test(`refuse plus de ${DELETE_MANY_LINKS_MAX} liens`, () => {
    const ids = Array.from(
      { length: DELETE_MANY_LINKS_MAX + 1 },
      (_, i) => `l${i}`
    )
    expect(linksValidator.validateDeleteMany({ ids }).success).toBe(false)
  })

  test("refuse un id vide", () => {
    expect(linksValidator.validateDeleteMany({ ids: [" "] }).success).toBe(
      false
    )
  })
})

describe("liens vers une page de l'application", () => {
  test.each([
    "/",
    "/properties",
    "/properties?category=Appartement&order=desc&limit=25",
    "/clients/abc-123",
    "/liens-utiles#haut",
    "/une-page-qui-n-existe-pas",
    "/properties?name=Villa shell",
  ])("accepte %s, sans vérifier que la route existe", (url) => {
    expect(isInternalPath(url)).toBe(true)
    const result = linksValidator.validateCreate({ ...valid, url })
    expect(result.success).toBe(true)
    expect(result.data?.url).toBe(url)
  })

  test.each([
    ["//evil.fr", "un chemin sans protocole : un autre site"],
    ["//evil.fr/path", "idem avec un chemin"],
    ["/\\evil.fr", "l'antislash est lu comme une barre"],
    ["/ok\\x", "antislash"],
    ["/ok\nx", "caractère de contrôle"],
    ["/api", "l'API n'est pas une page"],
    ["/api/v1/clients", "l'API n'est pas une page"],
    ["/API/auth/sign-out", "l'API, casse comprise"],
    ["/api?x=1", "l'API avec une query"],
    ["properties", "sans barre initiale"],
    ["./properties", "chemin relatif"],
  ])("refuse %s (%s)", (url) => {
    expect(isInternalPath(url)).toBe(false)
    expect(linksValidator.validateCreate({ ...valid, url }).success).toBe(false)
  })

  test("« /apropos » n'est pas /api", () => {
    expect(isInternalPath("/apropos")).toBe(true)
  })

  test("une page de l'application n'est pas une adresse web à interroger", () => {
    expect(isPublicWebUrl("/properties")).toBe(false)
  })

  test("l'erreur nomme les trois formes acceptées", () => {
    const result = linksValidator.validateCreate({
      ...valid,
      url: "ftp://x.fr",
    })
    expect(result.error?.issues[0].message).toBe(
      "Adresse invalide : elle commence par https://, http:// ou / (page de l'application)."
    )
  })
})
