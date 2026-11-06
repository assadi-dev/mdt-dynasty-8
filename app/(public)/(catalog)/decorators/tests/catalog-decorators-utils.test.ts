import { describe, expect, test } from "vitest"

import { nextCatalogPage } from "@/app/(public)/catalog/lib/infinite-pages"
import type { PublicDecorator } from "@/features/decorators/dto/schema"

import {
  CATALOG_DECORATORS_PAGE_SIZE,
  toCatalogDecorators,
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
