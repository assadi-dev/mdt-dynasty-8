// @vitest-environment node
import { describe, expect, test } from "vitest"

import { DECORATOR_SEARCH_MAX_LENGTH } from "../dto/schema"
import { decoratorsValidator } from "../dto/validator"

const valid = {
  firstName: "Rose",
  lastName: "De Bellombre",
  phone: "555-2901",
  email: "rosedebellombr@mail.fb",
  experience: "Amateur",
  averageCreationTime: "Quelques heures / Jours",
  decorationType: "Pas de type de décoration, est apte à tout style",
  photoId: "media-id",
}

describe("validateCreate : date de création facultative", () => {
  const base = { firstName: "Rose", lastName: "Lyons" }

  test("sans date de création, le DTO est valide et n'en porte pas", () => {
    const result = decoratorsValidator.validateCreate(base)
    expect(result.success).toBe(true)
    expect(result.data).not.toHaveProperty("createdAt")
  })

  test("avec une date ISO valide, elle est gardée telle quelle (texte)", () => {
    expect(
      decoratorsValidator.validateCreate({
        ...base,
        createdAt: "2026-10-30T22:50:48.000Z",
      }).data
    ).toMatchObject({ createdAt: "2026-10-30T22:50:48.000Z" })
  })

  test("refuse une date illisible ou dans le futur", () => {
    for (const createdAt of ["hier", "2999-01-01T00:00:00.000Z"]) {
      expect(
        decoratorsValidator.validateCreate({ ...base, createdAt }).success
      ).toBe(false)
    }
  })
})

describe("validateCreate", () => {
  test("accepte une fiche complète et retire les espaces autour du texte", () => {
    const result = decoratorsValidator.validateCreate({
      ...valid,
      firstName: "  Rose ",
      phone: " 555-2901 ",
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual(valid)
  })

  test("seuls le prénom et le nom sont obligatoires : les textes sont vides, la photo à null", () => {
    const result = decoratorsValidator.validateCreate({
      firstName: "Romy",
      lastName: "Lyons",
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({
      firstName: "Romy",
      lastName: "Lyons",
      phone: "",
      email: "",
      experience: "",
      averageCreationTime: "",
      decorationType: "",
      photoId: null,
    })
  })

  test("prénom et nom sont obligatoires", () => {
    for (const [field, value, message] of [
      ["firstName", "  ", "Saisissez le prénom."],
      ["lastName", "", "Saisissez le nom."],
    ] as const) {
      const result = decoratorsValidator.validateCreate({
        ...valid,
        [field]: value,
      })
      expect(result.success).toBe(false)
      expect(result.error?.issues[0].message).toBe(message)
    }
  })

  test("l'email est mis en minuscules ; vide, il n'est pas exigé", () => {
    expect(
      decoratorsValidator.validateCreate({
        ...valid,
        email: " Rose.Bellombre@Mail.FB ",
      }).data?.email
    ).toBe("rose.bellombre@mail.fb")
    expect(
      decoratorsValidator.validateCreate({ ...valid, email: "" }).success
    ).toBe(true)
  })

  test("refuse un email mal formé (le « x » de la V1)", () => {
    for (const email of ["x", "rose@", "rose mail.fb"]) {
      const result = decoratorsValidator.validateCreate({ ...valid, email })
      expect(result.success).toBe(false)
      expect(result.error?.issues[0].message).toBe("Adresse email invalide.")
    }
  })

  test("refuse un téléphone mal formé ou trop long", () => {
    for (const phone of ["abc", "555-2901 poste 3", "0".repeat(21)]) {
      expect(
        decoratorsValidator.validateCreate({ ...valid, phone }).success
      ).toBe(false)
    }
  })

  test("l'expérience est un texte libre", () => {
    expect(
      decoratorsValidator.validateCreate({
        ...valid,
        experience: "  Décoratrice depuis 3 ans ",
      }).data?.experience
    ).toBe("Décoratrice depuis 3 ans")
  })

  test("refuse les textes trop longs", () => {
    for (const [field, length] of [
      ["firstName", 61],
      ["experience", 61],
      ["averageCreationTime", 101],
      ["decorationType", 501],
    ] as const) {
      expect(
        decoratorsValidator.validateCreate({
          ...valid,
          [field]: "a".repeat(length),
        }).success
      ).toBe(false)
    }
  })
})

describe("validateUpdate", () => {
  test("modification partielle : seuls les champs envoyés sont gardés", () => {
    const result = decoratorsValidator.validateUpdate({ experience: "expert" })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ experience: "expert" })
  })

  test("vider un champ facultatif est une modification", () => {
    expect(
      decoratorsValidator.validateUpdate({ email: "", experience: "" }).data
    ).toEqual({ email: "", experience: "" })
  })

  test("refuse une modification vide", () => {
    const result = decoratorsValidator.validateUpdate({})
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe(
      "Aucune modification à enregistrer."
    )
  })

  test("la photo n'y passe pas : elle a sa propre action", () => {
    expect(
      decoratorsValidator.validateUpdate({ photoId: "media-id" }).success
    ).toBe(false)
  })
})

describe("validateUpdatePhoto", () => {
  test("accepte un média ou null (retirer la photo)", () => {
    expect(
      decoratorsValidator.validateUpdatePhoto({ photoId: "media-id" }).data
    ).toEqual({ photoId: "media-id" })
    expect(
      decoratorsValidator.validateUpdatePhoto({ photoId: null }).data
    ).toEqual({ photoId: null })
  })

  test("refuse un id vide ou absent", () => {
    expect(
      decoratorsValidator.validateUpdatePhoto({ photoId: " " }).success
    ).toBe(false)
    expect(decoratorsValidator.validateUpdatePhoto({}).success).toBe(false)
  })
})

describe("validateList", () => {
  test("sans argument : première page, tri par date d'ajout décroissante", () => {
    expect(decoratorsValidator.validateList({}).data).toEqual({
      page: 1,
      pageSize: 25,
      search: "",
      orderBy: "createdAt",
      orderDirection: "desc",
    })
  })

  test("relit la query string : nombres en texte", () => {
    expect(
      decoratorsValidator.validateList({
        page: "2",
        pageSize: "10",
        search: " amateur ",
        orderBy: "lastName",
        orderDirection: "asc",
      }).data
    ).toEqual({
      page: 2,
      pageSize: 10,
      search: "amateur",
      orderBy: "lastName",
      orderDirection: "asc",
    })
  })

  test("refuse un tri hors de la liste", () => {
    expect(decoratorsValidator.validateList({ orderBy: "email" }).success).toBe(
      false
    )
  })
})

describe("validateDeleteMany", () => {
  test("retire les doublons", () => {
    expect(
      decoratorsValidator.validateDeleteMany({ ids: ["a", "b", "a"] }).data
    ).toEqual({ ids: ["a", "b"] })
  })

  test("refuse une sélection vide ou trop grande", () => {
    expect(decoratorsValidator.validateDeleteMany({ ids: [] }).success).toBe(
      false
    )
    expect(
      decoratorsValidator.validateDeleteMany({
        ids: Array.from({ length: 101 }, (_, index) => `id-${index}`),
      }).success
    ).toBe(false)
  })
})

describe("validateCatalogList", () => {
  test("sans argument : première page, taille par défaut, recherche vide, les plus récents", () => {
    const result = decoratorsValidator.validateCatalogList({})
    expect(result.success).toBe(true)
    expect(result.data).toEqual({
      page: 1,
      pageSize: 25,
      search: "",
      orderBy: "createdAt",
      orderDirection: "desc",
    })
  })

  test("relit la query string, nettoie la recherche et retire tout autre paramètre", () => {
    const result = decoratorsValidator.validateCatalogList({
      page: "2",
      pageSize: "12",
      search: "  perez ",
      orderBy: "createdAt",
      orderDirection: "desc",
      typeId: "inconnu",
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({
      page: 2,
      pageSize: 12,
      search: "perez",
      orderBy: "createdAt",
      orderDirection: "desc",
    })
  })

  test("une recherche de la longueur maximale passe", () => {
    expect(
      decoratorsValidator.validateCatalogList({
        search: "a".repeat(DECORATOR_SEARCH_MAX_LENGTH),
      }).success
    ).toBe(true)
  })

  test.each([
    { page: "abc" },
    { page: 0 },
    { pageSize: 0 },
    { pageSize: 101 },
    // Le back-office trie aussi par prénom ou date de modification : pas la page publique.
    { orderBy: "firstName" },
    { orderBy: "updatedAt" },
    { orderBy: "phone" },
    { orderDirection: "haut" },
    { search: "a".repeat(DECORATOR_SEARCH_MAX_LENGTH + 1) },
  ])("refuse %j", (query) => {
    expect(decoratorsValidator.validateCatalogList(query).success).toBe(false)
  })
})
