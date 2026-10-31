// @vitest-environment node
import { describe, expect, test } from "vitest"

import { DELETE_MANY_MEDIAS_MAX } from "../dto/schema"
import { mediasValidator } from "../dto/validator"

const valid = {
  originalName: "Mon Salon.JPG",
  size: 19,
  mimetype: "image/jpeg",
  extension: "jpg",
  key: "photos/1760875200000.jpg",
}

describe("validateCreate", () => {
  test("accepte un fichier complet", () => {
    const result = mediasValidator.validateCreate(valid)
    expect(result.success).toBe(true)
    expect(result.data).toEqual(valid)
  })

  test("retire les espaces du nom et passe le type et l'extension en minuscules", () => {
    const result = mediasValidator.validateCreate({
      ...valid,
      originalName: "  Salon.JPG ",
      mimetype: " IMAGE/JPEG ",
      extension: " JPG ",
    })
    expect(result.data).toMatchObject({
      originalName: "Salon.JPG",
      mimetype: "image/jpeg",
      extension: "jpg",
    })
  })

  test("tous les champs sont obligatoires", () => {
    for (const field of Object.keys(valid)) {
      const { [field as keyof typeof valid]: _omitted, ...rest } = valid
      expect(mediasValidator.validateCreate(rest).success).toBe(false)
    }
  })

  test("refuse un nom vide ou de plus de 255 caractères", () => {
    for (const originalName of ["  ", "a".repeat(256)]) {
      expect(
        mediasValidator.validateCreate({ ...valid, originalName }).success
      ).toBe(false)
    }
  })

  test("refuse une taille nulle, négative, décimale ou en texte", () => {
    for (const size of [0, -1, 1.5, "19"]) {
      expect(mediasValidator.validateCreate({ ...valid, size }).success).toBe(
        false
      )
    }
  })

  test("refuse un type MIME mal formé ou avec paramètre", () => {
    for (const mimetype of [
      "jpeg",
      "image/",
      "/jpeg",
      "image/jpeg; charset=utf-8",
      "image jpeg",
    ]) {
      expect(
        mediasValidator.validateCreate({ ...valid, mimetype }).success
      ).toBe(false)
    }
  })

  test("refuse une extension avec un point, vide ou trop longue", () => {
    for (const extension of [".jpg", "tar.gz", "", "a".repeat(11)]) {
      expect(
        mediasValidator.validateCreate({ ...valid, extension }).success
      ).toBe(false)
    }
  })

  test("refuse une clé que le stockage refuserait", () => {
    for (const key of [
      "",
      "/photos/a.jpg",
      "photos/",
      "photos/../a.jpg",
      " photos/a.jpg",
    ]) {
      expect(mediasValidator.validateCreate({ ...valid, key }).success).toBe(
        false
      )
    }
  })
})

describe("validateId et validateKey", () => {
  test("un identifiant vide est refusé, sans espaces autour sinon", () => {
    expect(mediasValidator.validateId("  ").success).toBe(false)
    expect(mediasValidator.validateId(" abc ").data).toBe("abc")
  })

  test("une clé vide ou hors règle du stockage est refusée, une clé valide passe telle quelle", () => {
    expect(mediasValidator.validateKey("").success).toBe(false)
    expect(mediasValidator.validateKey("photos/../x.jpg").success).toBe(false)
    expect(mediasValidator.validateKey("photos/1760875200000.jpg").data).toBe(
      "photos/1760875200000.jpg"
    )
  })

  test("les clés des photos de décorateur, de bien et d'employé (un sous-dossier) sont valides, sans barre oblique initiale", () => {
    for (const key of [
      "photos/decorators/1760875200000.jpg",
      "photos/properties/1760875200000.png",
      "photos/employees/1760875200000.webp",
    ]) {
      expect(mediasValidator.validateKey(key).data).toBe(key)
      expect(mediasValidator.validateCreate({ ...valid, key }).success).toBe(
        true
      )
      expect(mediasValidator.validateKey(`/${key}`).success).toBe(false)
    }
  })
})

describe("validateDeleteMany", () => {
  test("accepte une sélection et retire les doublons", () => {
    const result = mediasValidator.validateDeleteMany({
      ids: ["a", "b", "a"],
    })
    expect(result.data).toEqual({ ids: ["a", "b"] })
  })

  test("refuse une sélection vide ou sans ids", () => {
    expect(mediasValidator.validateDeleteMany({ ids: [] }).success).toBe(false)
    expect(mediasValidator.validateDeleteMany({}).success).toBe(false)
  })

  test("refuse un identifiant vide", () => {
    expect(
      mediasValidator.validateDeleteMany({ ids: ["a", " "] }).success
    ).toBe(false)
  })

  test(`refuse plus de ${DELETE_MANY_MEDIAS_MAX} fichiers`, () => {
    const ids = Array.from({ length: DELETE_MANY_MEDIAS_MAX + 1 }, (_, i) =>
      String(i)
    )
    expect(mediasValidator.validateDeleteMany({ ids }).success).toBe(false)
    expect(
      mediasValidator.validateDeleteMany({ ids: ids.slice(1) }).success
    ).toBe(true)
  })
})

describe("validateDeleteManyByKeys", () => {
  test("accepte une sélection de clés et retire les doublons", () => {
    const result = mediasValidator.validateDeleteManyByKeys({
      keys: ["photos/a.jpg", "photos/b.jpg", "photos/a.jpg"],
    })
    expect(result.data).toEqual({ keys: ["photos/a.jpg", "photos/b.jpg"] })
  })

  test("refuse une sélection vide ou sans keys", () => {
    expect(mediasValidator.validateDeleteManyByKeys({ keys: [] }).success).toBe(
      false
    )
    expect(mediasValidator.validateDeleteManyByKeys({}).success).toBe(false)
  })

  test("refuse une clé que le stockage refuserait", () => {
    for (const key of [
      "",
      "/photos/a.jpg",
      "photos/../a.jpg",
      " photos/a.jpg",
    ]) {
      expect(
        mediasValidator.validateDeleteManyByKeys({
          keys: ["photos/a.jpg", key],
        }).success
      ).toBe(false)
    }
  })

  test(`refuse plus de ${DELETE_MANY_MEDIAS_MAX} fichiers`, () => {
    const keys = Array.from(
      { length: DELETE_MANY_MEDIAS_MAX + 1 },
      (_, i) => `photos/${i}.jpg`
    )
    expect(mediasValidator.validateDeleteManyByKeys({ keys }).success).toBe(
      false
    )
    expect(
      mediasValidator.validateDeleteManyByKeys({ keys: keys.slice(1) }).success
    ).toBe(true)
  })
})
