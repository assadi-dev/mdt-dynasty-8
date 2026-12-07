import { describe, expect, test } from "vitest"

import {
  listCatalogPropertiesSchema,
  PROPERTY_SEARCH_MAX_LENGTH,
} from "@/features/properties/dto/schema"

import { toPropertiesUrl } from "../../services/gallery.utils"
import {
  CATALOG_PAGE_SIZE,
  CATALOG_SORTS,
  countCatalogSelectorFilters,
  EMPTY_CATALOG_FILTERS,
  isDefaultCatalogView,
  loadCatalogSearchParams,
  toCatalogDraft,
  toCatalogPagePath,
  toCatalogQuery,
  toCatalogSearchParams,
  toCatalogSort,
  toCatalogStartPage,
  type CatalogSort,
} from "../services/catalog-properties.utils"

describe("l'URL de la Galerie de l'accueil", () => {
  test("les filtres que la Galerie pose dans l'URL se relisent tels quels, en brouillon comme en requête valide", () => {
    const draft = {
      search: "villa",
      typeId: "type-garage",
      categoryId: "cat-prestige",
      isAvailable: "false" as const,
    }
    const url = toPropertiesUrl(draft)
    const params = loadCatalogSearchParams(url.slice(url.indexOf("?")))

    expect(toCatalogDraft(params)).toEqual({ ...draft, sort: "recent" })
    const query = toCatalogQuery(params)
    expect(query).toEqual({
      pageSize: CATALOG_PAGE_SIZE,
      search: "villa",
      typeId: "type-garage",
      categoryId: "cat-prestige",
      isAvailable: false,
    })
    // La requête est celle que le service public accepte.
    expect(listCatalogPropertiesSchema.safeParse(query).success).toBe(true)
  })
})

describe("les pages numérotées", () => {
  test.each([
    ["", 1],
    ["?page=3", 3],
    ["?page=0", 1],
    ["?page=-4", 1],
    ["?page=abc", 1],
  ])("« %s » part de la page %i", (search, page) => {
    expect(toCatalogStartPage(loadCatalogSearchParams(search))).toBe(page)
  })

  test("l'adresse d'une page : la première ne s'écrit pas, les filtres se gardent", () => {
    expect(toCatalogPagePath(1)).toBe("/properties")
    expect(toCatalogPagePath(3)).toBe("/properties?page=3")
    expect(
      toCatalogPagePath(2, loadCatalogSearchParams("?search=villa&page=9"))
    ).toBe("/properties?search=villa&page=2")
  })

  test.each([
    ["", true],
    ["?page=2", true],
    ["?search=villa", false],
    ["?isAvailable=true", false],
    ["?orderBy=name&orderDirection=asc", false],
  ])("« %s » est le catalogue entier : %s", (search, expected) => {
    expect(isDefaultCatalogView(loadCatalogSearchParams(search))).toBe(expected)
  })
})

describe("toCatalogQuery", () => {
  test("sans paramètre : la seule taille de page, l'API applique ses défauts", () => {
    expect(toCatalogQuery(loadCatalogSearchParams(""))).toEqual({
      pageSize: CATALOG_PAGE_SIZE,
    })
  })

  test("les valeurs vides ou illisibles sont omises, la recherche est coupée à sa longueur maximale", () => {
    const long = "a".repeat(PROPERTY_SEARCH_MAX_LENGTH + 20)
    const query = toCatalogQuery(
      loadCatalogSearchParams(
        `?search=${long}&typeId=&isAvailable=peut-etre&orderBy=salePrice&orderDirection=haut`
      )
    )
    expect(query).toEqual({
      pageSize: CATALOG_PAGE_SIZE,
      search: "a".repeat(PROPERTY_SEARCH_MAX_LENGTH),
    })
  })
})

describe("le tri", () => {
  test.each(Object.keys(CATALOG_SORTS) as CatalogSort[])(
    "« %s » fait l'aller-retour brouillon → URL → brouillon",
    (sort) => {
      const params = toCatalogSearchParams({ ...EMPTY_CATALOG_FILTERS, sort })
      expect(toCatalogSort(params)).toBe(sort)
    }
  )

  test("le tri par défaut ne s'écrit pas dans l'URL", () => {
    expect(toCatalogSearchParams(EMPTY_CATALOG_FILTERS)).toEqual({
      search: "",
      typeId: null,
      categoryId: null,
      isAvailable: null,
      orderBy: null,
      orderDirection: null,
      page: 1,
    })
  })

  test("un sens absent est celui de l'API (`desc`) ; un couple inconnu revient au défaut", () => {
    expect(toCatalogSort({ orderBy: "name", orderDirection: null })).toBe(
      "nameDesc"
    )
    expect(toCatalogSort({ orderBy: null, orderDirection: "asc" })).toBe(
      "oldest"
    )
    expect(toCatalogSort({ orderBy: null, orderDirection: null })).toBe(
      "recent"
    )
  })
})

describe("countCatalogSelectorFilters", () => {
  test("compte les listes du popover qui ne sont pas à leur défaut, jamais la recherche", () => {
    expect(countCatalogSelectorFilters(EMPTY_CATALOG_FILTERS)).toBe(0)
    expect(
      countCatalogSelectorFilters({ ...EMPTY_CATALOG_FILTERS, search: "villa" })
    ).toBe(0)
    expect(
      countCatalogSelectorFilters({
        ...EMPTY_CATALOG_FILTERS,
        typeId: "type-garage",
        isAvailable: "false",
      })
    ).toBe(2)
    expect(
      countCatalogSelectorFilters({
        search: "",
        typeId: "type-garage",
        categoryId: "cat-prestige",
        isAvailable: "true",
        sort: "nameAsc",
      })
    ).toBe(4)
  })
})
