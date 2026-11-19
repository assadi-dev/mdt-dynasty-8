// @vitest-environment node
import { describe, expect, test } from "vitest"

import { GALLERY_CATEGORIES_MAX, GALLERY_PROPERTIES_MAX } from "../dto/schema"
import { galleryValidator } from "../dto/validator"

const ids = (prefix: string, length: number) =>
  Array.from({ length }, (_, index) => `${prefix}-${index}`)

describe("validatePublish", () => {
  test("accepte une galerie vide et une catégorie sans bien", () => {
    expect(galleryValidator.validatePublish({ categories: [] }).success).toBe(
      true
    )
    expect(
      galleryValidator.validatePublish({
        categories: [{ categoryId: "cat", propertyIds: [] }],
      }).data
    ).toEqual({
      categories: [{ categoryId: "cat", isVisible: true, propertyIds: [] }],
    })
  })

  test("accepte les limites et un même bien dans deux catégories", () => {
    const categories = ids("cat", GALLERY_CATEGORIES_MAX).map((categoryId) => ({
      categoryId,
      propertyIds: ids("bien", GALLERY_PROPERTIES_MAX),
    }))
    expect(galleryValidator.validatePublish({ categories }).success).toBe(true)
  })

  test.each([
    [
      "11 catégories",
      ids("cat", GALLERY_CATEGORIES_MAX + 1).map((categoryId) => ({
        categoryId,
        propertyIds: [],
      })),
      "Pas plus de 10 catégories dans la galerie.",
    ],
    [
      "11 biens dans une catégorie",
      [
        {
          categoryId: "cat",
          propertyIds: ids("bien", GALLERY_PROPERTIES_MAX + 1),
        },
      ],
      "Pas plus de 10 biens par catégorie.",
    ],
    [
      "une catégorie en double",
      [
        { categoryId: "cat", propertyIds: [] },
        { categoryId: "cat", propertyIds: [] },
      ],
      "Une catégorie ne figure qu'une fois dans la galerie.",
    ],
    [
      "un bien en double dans une catégorie",
      [{ categoryId: "cat", propertyIds: ["bien", "bien"] }],
      "Un bien ne figure qu'une fois par catégorie.",
    ],
  ])("refuse %s", (_, categories, message) => {
    const result = galleryValidator.validatePublish({ categories })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe(message)
  })
})
