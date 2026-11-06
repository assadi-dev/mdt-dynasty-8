import { describe, expect, test } from "vitest"

import {
  GALLERY_CATEGORIES_MAX,
  GALLERY_PROPERTIES_MAX,
} from "@/features/gallery/dto/schema"
import { normalizeText } from "@/lib/normalize-text"

import {
  describeChanges,
  galleryDraftReducer,
  otherRanks,
  toDraftProperty,
  toPublishDto,
} from "../services/gallery.utils"
import type { GalleryDraft, GalleryDraftProperty } from "../types/gallery"

const property = (id: string): GalleryDraftProperty => ({
  id,
  name: `Bien ${id}`,
  isOnline: true,
  isAvailable: true,
  coverUrl: null,
})

const category = (
  id: string,
  propertyIds: string[] = [],
  isVisible = true
): GalleryDraft[number] => ({
  id,
  name: `Catégorie ${id}`,
  isVisible,
  properties: propertyIds.map(property),
})

const ids = (draft: GalleryDraft) => draft.map(({ id }) => id)
const propertyIds = (draft: GalleryDraft, id: string) =>
  draft.find((item) => item.id === id)!.properties.map((item) => item.id)

const SAVED: GalleryDraft = [
  category("villas", ["a", "b", "c"]),
  category("lofts", ["d"]),
  category("maisons", []),
]

describe("galleryDraftReducer — catégories", () => {
  test("monte et descend une catégorie, sans sortir de la liste", () => {
    expect(
      ids(
        galleryDraftReducer(SAVED, {
          type: "moveCategory",
          id: "lofts",
          offset: -1,
        })
      )
    ).toEqual(["lofts", "villas", "maisons"])
    expect(
      ids(
        galleryDraftReducer(SAVED, {
          type: "moveCategory",
          id: "villas",
          offset: -1,
        })
      )
    ).toEqual(["villas", "lofts", "maisons"])
    expect(
      ids(
        galleryDraftReducer(SAVED, {
          type: "moveCategory",
          id: "maisons",
          offset: 1,
        })
      )
    ).toEqual(["villas", "lofts", "maisons"])
  })

  test("un id inconnu ne change rien", () => {
    expect(
      galleryDraftReducer(SAVED, { type: "moveCategory", id: "?", offset: 1 })
    ).toEqual(SAVED)
  })

  test("un glissement pose l'ordre reçu et garde les catégories qu'il oublie", () => {
    expect(
      ids(
        galleryDraftReducer(SAVED, {
          type: "reorderCategories",
          ids: ["maisons", "villas"],
        })
      )
    ).toEqual(["maisons", "villas", "lofts"])
  })

  test("masque et réaffiche une catégorie", () => {
    const hidden = galleryDraftReducer(SAVED, {
      type: "toggleVisibility",
      id: "villas",
    })
    expect(hidden[0].isVisible).toBe(false)
    expect(
      galleryDraftReducer(hidden, { type: "toggleVisibility", id: "villas" })[0]
        .isVisible
    ).toBe(true)
  })

  test("ajoute une catégorie vide et visible, une seule fois", () => {
    const added = galleryDraftReducer(SAVED, {
      type: "addCategory",
      id: "penthouses",
      name: "Penthouses",
    })
    expect(added.at(-1)).toEqual({
      id: "penthouses",
      name: "Penthouses",
      isVisible: true,
      properties: [],
    })
    expect(
      galleryDraftReducer(added, {
        type: "addCategory",
        id: "penthouses",
        name: "Penthouses",
      })
    ).toHaveLength(4)
  })

  test(`n'ajoute pas au-delà de ${GALLERY_CATEGORIES_MAX} catégories`, () => {
    const full = Array.from({ length: GALLERY_CATEGORIES_MAX }, (_, index) =>
      category(`c${index}`)
    )
    expect(
      galleryDraftReducer(full, { type: "addCategory", id: "x", name: "X" })
    ).toBe(full)
  })

  test("retire une catégorie et ses biens", () => {
    expect(
      ids(galleryDraftReducer(SAVED, { type: "removeCategory", id: "villas" }))
    ).toEqual(["lofts", "maisons"])
  })
})

describe("galleryDraftReducer — biens", () => {
  test("ajoute des biens à la suite, sans doublon dans la catégorie", () => {
    const next = galleryDraftReducer(SAVED, {
      type: "addProperties",
      categoryId: "villas",
      properties: [property("b"), property("e"), property("f")],
    })
    expect(propertyIds(next, "villas")).toEqual(["a", "b", "c", "e", "f"])
  })

  test(`s'arrête à ${GALLERY_PROPERTIES_MAX} biens par catégorie`, () => {
    const nine = category(
      "villas",
      Array.from({ length: 9 }, (_, index) => `p${index}`)
    )
    const next = galleryDraftReducer([nine], {
      type: "addProperties",
      categoryId: "villas",
      properties: [property("x"), property("y")],
    })
    expect(propertyIds(next, "villas")).toHaveLength(GALLERY_PROPERTIES_MAX)
    expect(propertyIds(next, "villas").at(-1)).toBe("x")
  })

  test("un même bien peut figurer dans deux catégories", () => {
    const next = galleryDraftReducer(SAVED, {
      type: "addProperties",
      categoryId: "lofts",
      properties: [property("a")],
    })
    expect(propertyIds(next, "lofts")).toEqual(["d", "a"])
    expect(propertyIds(next, "villas")).toEqual(["a", "b", "c"])
  })

  test("retire un bien : les suivants remontent", () => {
    const next = galleryDraftReducer(SAVED, {
      type: "removeProperty",
      categoryId: "villas",
      propertyId: "a",
    })
    expect(propertyIds(next, "villas")).toEqual(["b", "c"])
  })

  test("avance et recule un bien, sans sortir de la liste", () => {
    const move = (propertyId: string, offset: number) =>
      propertyIds(
        galleryDraftReducer(SAVED, {
          type: "moveProperty",
          categoryId: "villas",
          propertyId,
          offset,
        }),
        "villas"
      )
    expect(move("b", -1)).toEqual(["b", "a", "c"])
    expect(move("b", 1)).toEqual(["a", "c", "b"])
    expect(move("a", -1)).toEqual(["a", "b", "c"])
    expect(move("c", 1)).toEqual(["a", "b", "c"])
  })

  test("un glissement pose l'ordre reçu et garde les biens qu'il oublie", () => {
    const next = galleryDraftReducer(SAVED, {
      type: "reorderProperties",
      categoryId: "villas",
      ids: ["c", "a"],
    })
    expect(propertyIds(next, "villas")).toEqual(["c", "a", "b"])
  })

  test("ne touche pas aux autres catégories", () => {
    const next = galleryDraftReducer(SAVED, {
      type: "removeProperty",
      categoryId: "villas",
      propertyId: "a",
    })
    expect(next[1]).toBe(SAVED[1])
  })
})

describe("toPublishDto", () => {
  test("la galerie entière, dans l'ordre", () => {
    expect(
      toPublishDto([category("villas", ["a", "b"], false), category("lofts")])
    ).toEqual({
      categories: [
        { categoryId: "villas", isVisible: false, propertyIds: ["a", "b"] },
        { categoryId: "lofts", isVisible: true, propertyIds: [] },
      ],
    })
  })
})

describe("describeChanges", () => {
  const labels = (draft: GalleryDraft) =>
    describeChanges(SAVED, draft).map(({ label }) => label)

  test("rien ne change : aucune modification", () => {
    expect(labels(SAVED)).toEqual([])
  })

  test("revenir à l'état enregistré efface la modification", () => {
    const moved = galleryDraftReducer(SAVED, {
      type: "moveCategory",
      id: "lofts",
      offset: -1,
    })
    const back = galleryDraftReducer(moved, {
      type: "moveCategory",
      id: "lofts",
      offset: 1,
    })
    expect(labels(moved)).toEqual(["Ordre des catégories"])
    expect(labels(back)).toEqual([])
  })

  test("ajouter une catégorie ne compte pas comme un changement d'ordre", () => {
    const added = galleryDraftReducer(SAVED, {
      type: "addCategory",
      id: "penthouses",
      name: "Penthouses",
    })
    expect(labels(added)).toEqual(["« Penthouses » ajoutée"])
  })

  test("retirer une catégorie, sans changement d'ordre des autres", () => {
    const removed = galleryDraftReducer(SAVED, {
      type: "removeCategory",
      id: "lofts",
    })
    expect(labels(removed)).toEqual(["« Catégorie lofts » retirée"])
  })

  test("masquer et afficher une catégorie", () => {
    const hidden = galleryDraftReducer(SAVED, {
      type: "toggleVisibility",
      id: "villas",
    })
    expect(labels(hidden)).toEqual(["« Catégorie villas » masquée"])
    const saved = [category("villas", [], false)]
    expect(
      describeChanges(saved, [category("villas", [], true)]).map(
        ({ label }) => label
      )
    ).toEqual(["« Catégorie villas » affichée"])
  })

  test("une ligne par catégorie dont les biens changent, ordre compris", () => {
    const edited = galleryDraftReducer(
      galleryDraftReducer(SAVED, {
        type: "moveProperty",
        categoryId: "villas",
        propertyId: "b",
        offset: -1,
      }),
      {
        type: "addProperties",
        categoryId: "lofts",
        properties: [property("e")],
      }
    )
    expect(labels(edited)).toEqual([
      "Biens de « Catégorie villas »",
      "Biens de « Catégorie lofts »",
    ])
  })

  test("plusieurs sujets : l'ordre d'abord, puis chaque catégorie", () => {
    const edited = galleryDraftReducer(
      galleryDraftReducer(SAVED, {
        type: "moveCategory",
        id: "maisons",
        offset: -1,
      }),
      { type: "removeProperty", categoryId: "villas", propertyId: "a" }
    )
    expect(labels(edited)).toEqual([
      "Ordre des catégories",
      "Biens de « Catégorie villas »",
    ])
  })
})

describe("otherRanks", () => {
  const draft: GalleryDraft = [
    category("villas", ["a", "b"]),
    category("lofts", ["a"]),
    category("maisons", ["a", "c"]),
  ]

  test("les rangs des autres catégories qui ont déjà le bien", () => {
    expect(otherRanks(draft, "villas", "a")).toEqual([2, 3])
    expect(otherRanks(draft, "lofts", "a")).toEqual([1, 3])
  })

  test("aucun rang si le bien n'est que dans cette catégorie, ou nulle part", () => {
    expect(otherRanks(draft, "villas", "b")).toEqual([])
    expect(otherRanks(draft, "villas", "z")).toEqual([])
  })
})

describe("toDraftProperty", () => {
  test("garde ce que la galerie affiche et marque le bien en ligne", () => {
    expect(
      toDraftProperty({
        id: "a",
        name: "Villa Aurore",
        categoryId: "villas",
        isAvailable: false,
        coverUrl: "/api/v1/media?key=a",
      })
    ).toEqual({
      id: "a",
      name: "Villa Aurore",
      isOnline: true,
      isAvailable: false,
      coverUrl: "/api/v1/media?key=a",
    })
  })
})

describe("normalizeText", () => {
  test("sans casse ni accents", () => {
    expect(normalizeText("  Hôtel VASSEUR ")).toBe("hotel vasseur")
    expect(normalizeText("Penthouse Belvédère")).toBe("penthouse belvedere")
  })
})
