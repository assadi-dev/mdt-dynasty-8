import { describe, expect, test } from "vitest"

import { nextCatalogPage } from "@/app/(public)/catalog/lib/infinite-pages"
import type { PublicDecorator } from "@/features/decorators/dto/schema"

import { DECORATOR_SEARCH_MAX_LENGTH } from "@/features/decorators/dto/schema"

import {
  CATALOG_DECORATOR_SORT_KEYS,
  CATALOG_DECORATOR_SORTS,
  CATALOG_DECORATORS_PAGE_SIZE,
  CATALOG_DECORATORS_SEARCH_DEBOUNCE_MS,
  DEFAULT_CATALOG_DECORATOR_SORT,
  isCatalogDecoratorSort,
  loadCatalogDecoratorsSearchParams,
  toCatalogDecoratorSort,
  toCatalogDecorators,
  toCatalogDecoratorsQuery,
} from "../services/catalog-decorators.utils"

const decorator = (id: string): PublicDecorator => ({
  id,
  firstName: "Rose",
  lastName: id,
  decorationType: "",
  photoUrl: null,
})

describe("la taille de page", () => {
  test.each([2, 3, 4])(
    "se divise par %i colonnes : des rangées entières",
    (columns) => {
      expect(CATALOG_DECORATORS_PAGE_SIZE % columns).toBe(0)
    }
  )
})

describe("toCatalogDecorators", () => {
  test("met les pages bout à bout, dans l'ordre", () => {
    expect(
      toCatalogDecorators([
        { items: [decorator("a"), decorator("b")] },
        { items: [decorator("c")] },
      ]).map((item) => item.id)
    ).toEqual(["a", "b", "c"])
  })

  test("un décorateur revenu sur la page suivante (décalage) ne compte qu'une fois", () => {
    expect(
      toCatalogDecorators([
        { items: [decorator("a"), decorator("b")] },
        { items: [decorator("b"), decorator("c")] },
      ]).map((item) => item.id)
    ).toEqual(["a", "b", "c"])
  })

  test("aucune page : une liste vide", () => {
    expect(toCatalogDecorators([])).toEqual([])
  })
})

describe("nextCatalogPage", () => {
  test("la page suivante, ou rien après la dernière", () => {
    expect(nextCatalogPage({ page: 1, pageCount: 3 })).toBe(2)
    expect(nextCatalogPage({ page: 3, pageCount: 3 })).toBeUndefined()
    expect(nextCatalogPage({ page: 1, pageCount: 0 })).toBeUndefined()
  })
})

describe("l'état d'URL (`loadCatalogDecoratorsSearchParams`, les parseurs du serveur et du navigateur)", () => {
  test("sans paramètre : recherche vide, les plus récents", async () => {
    expect(
      await loadCatalogDecoratorsSearchParams(Promise.resolve({}))
    ).toEqual({ search: "", orderBy: "createdAt", orderDirection: "desc" })
  })

  test("relit la recherche et le tri", async () => {
    expect(
      await loadCatalogDecoratorsSearchParams(
        Promise.resolve({
          search: "perez",
          orderBy: "createdAt",
          orderDirection: "desc",
        })
      )
    ).toEqual({ search: "perez", orderBy: "createdAt", orderDirection: "desc" })
  })

  test("une valeur de tri illisible revient au défaut", async () => {
    expect(
      await loadCatalogDecoratorsSearchParams(
        Promise.resolve({ orderBy: "phone", orderDirection: "haut" })
      )
    ).toMatchObject({ orderBy: "createdAt", orderDirection: "desc" })
  })
})

describe("toCatalogDecoratorsQuery", () => {
  test("sans recherche : la taille de page et le tri, sans `search`", () => {
    expect(
      toCatalogDecoratorsQuery({
        search: "  ",
        orderBy: "lastName",
        orderDirection: "asc",
      })
    ).toEqual({ pageSize: 12, orderBy: "lastName", orderDirection: "asc" })
  })

  test("la recherche est nettoyée et coupée à sa longueur maximale", () => {
    expect(
      toCatalogDecoratorsQuery({
        search: "  perez ",
        orderBy: "createdAt",
        orderDirection: "desc",
      })
    ).toEqual({
      pageSize: 12,
      search: "perez",
      orderBy: "createdAt",
      orderDirection: "desc",
    })
    const long = toCatalogDecoratorsQuery({
      search: "a".repeat(DECORATOR_SEARCH_MAX_LENGTH + 20),
      orderBy: "lastName",
      orderDirection: "asc",
    })
    expect(long.search).toHaveLength(DECORATOR_SEARCH_MAX_LENGTH)
  })
})

describe("le tri", () => {
  test("quatre choix, « Plus récents » d'abord et par défaut", () => {
    expect(CATALOG_DECORATOR_SORT_KEYS).toEqual([
      "recent",
      "oldest",
      "alphabetical",
      "alphabeticalReverse",
    ])
    expect(DEFAULT_CATALOG_DECORATOR_SORT).toBe("recent")
    expect(CATALOG_DECORATOR_SORTS.recent).toEqual({
      orderBy: "createdAt",
      orderDirection: "desc",
    })
  })

  test.each(CATALOG_DECORATOR_SORT_KEYS)(
    "« %s » se relit depuis son couple d'URL",
    (sort) => {
      expect(toCatalogDecoratorSort(CATALOG_DECORATOR_SORTS[sort])).toBe(sort)
    }
  )

  test("isCatalogDecoratorSort", () => {
    expect(isCatalogDecoratorSort("recent")).toBe(true)
    expect(isCatalogDecoratorSort("price")).toBe(false)
  })

  test("la recherche attend 500 ms", () => {
    expect(CATALOG_DECORATORS_SEARCH_DEBOUNCE_MS).toBe(500)
  })
})
