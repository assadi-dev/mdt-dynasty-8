// @vitest-environment node
import { describe, expect, test } from "vitest"

import { PROPERTY_PHOTOS_MAX } from "../dto/schema"
import { propertyPhotosValidator } from "../dto/validator"

describe("validateId", () => {
  test("rogne l'identifiant d'un média", () => {
    expect(propertyPhotosValidator.validateId(" media-1 ")).toMatchObject({
      success: true,
      data: "media-1",
    })
  })

  test("refuse un identifiant vide", () => {
    const result = propertyPhotosValidator.validateId("  ")
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe("Photo introuvable.")
  })
})

describe("validateAttach", () => {
  test("des ids de médias, dans l'ordre voulu", () => {
    expect(
      propertyPhotosValidator.validateAttach({ mediaIds: ["a", "b"] })
    ).toMatchObject({ success: true, data: { mediaIds: ["a", "b"] } })
  })

  test("un média répété ne compte qu'une fois : le premier rang gagne", () => {
    const result = propertyPhotosValidator.validateAttach({
      mediaIds: ["a", "b", "a", "c", "b"],
    })
    expect(result.data?.mediaIds).toEqual(["a", "b", "c"])
  })

  test("refuse une liste vide, trop longue ou un identifiant vide", () => {
    for (const mediaIds of [
      [],
      Array.from(
        { length: PROPERTY_PHOTOS_MAX + 1 },
        (_, index) => `m-${index}`
      ),
      ["a", ""],
      "a",
    ]) {
      expect(propertyPhotosValidator.validateAttach({ mediaIds }).success).toBe(
        false
      )
    }
  })
})

describe("validateReorder", () => {
  test("des ids dans l'ordre voulu", () => {
    expect(
      propertyPhotosValidator.validateReorder({ ids: ["b", "a"] })
    ).toMatchObject({ success: true, data: { ids: ["b", "a"] } })
  })

  test("refuse une liste vide ou sans `ids`", () => {
    expect(propertyPhotosValidator.validateReorder({ ids: [] }).success).toBe(
      false
    )
    expect(propertyPhotosValidator.validateReorder({}).success).toBe(false)
  })
})

describe("validateReplace", () => {
  test("accepte la liste entière des photos, dans l'ordre", () => {
    const result = propertyPhotosValidator.validateReplace({
      mediaIds: ["b", "a", "c"],
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ mediaIds: ["b", "a", "c"] })
  })

  test("un média répété ne compte qu'une fois, le premier rang gagne", () => {
    expect(
      propertyPhotosValidator.validateReplace({ mediaIds: ["a", "b", "a"] })
        .data
    ).toEqual({ mediaIds: ["a", "b"] })
  })

  test("refuse une liste vide, sans mediaIds, avec un identifiant vide ou au-delà du plafond", () => {
    const tooMany = Array.from(
      { length: PROPERTY_PHOTOS_MAX + 1 },
      (_, i) => `m-${i}`
    )
    for (const input of [
      { mediaIds: [] },
      {},
      { mediaIds: ["a", " "] },
      { mediaIds: tooMany },
    ]) {
      expect(propertyPhotosValidator.validateReplace(input).success).toBe(false)
    }
  })
})
