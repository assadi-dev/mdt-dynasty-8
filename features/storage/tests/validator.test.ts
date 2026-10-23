// @vitest-environment node
import { describe, expect, test } from "vitest"

import {
  STORAGE_DEFAULT_CONTENT_TYPE,
  STORAGE_KEY_MAX_BYTES,
  STORAGE_PRESIGN_DEFAULT_EXPIRES,
  STORAGE_PRESIGN_MAX_EXPIRES,
  STORAGE_PUT_MAX_SIZE,
} from "../dto/schema"
import { storageValidator } from "../dto/validator"

describe("validateKey", () => {
  test("accepte des clés d'objet ordinaires, avec des « dossiers »", () => {
    for (const key of [
      "photo.jpg",
      "properties/3f2a/9c1d.jpg",
      "employees/photo 1.png",
      "é/à.jpg",
      "a.b.c/d-e_f.txt",
    ]) {
      expect(storageValidator.validateKey(key).success).toBe(true)
    }
  })

  test("refuse une clé vide, ou à espace au bord (on ne la corrige pas en silence)", () => {
    for (const key of ["", " photo.jpg", "photo.jpg ", "\tphoto.jpg"]) {
      expect(storageValidator.validateKey(key).success).toBe(false)
    }
  })

  test("refuse un « / » au bord, un segment vide, « . » ou « .. » (un objet n'est pas un dossier)", () => {
    for (const key of [
      "/photo.jpg",
      "photo.jpg/",
      "a//b.jpg",
      "./photo.jpg",
      "a/./b.jpg",
      "../secret",
      "a/../b.jpg",
    ]) {
      expect(storageValidator.validateKey(key).success).toBe(false)
    }
  })

  test("refuse un antislash et les caractères de contrôle", () => {
    for (const key of [
      "a\\b.jpg",
      "a\u0000b.jpg",
      "a\nb.jpg",
      "a\u007fb.jpg",
    ]) {
      expect(storageValidator.validateKey(key).success).toBe(false)
    }
  })

  test("tient en 1024 octets UTF-8 : la limite se compte en octets, pas en caractères", () => {
    expect(
      storageValidator.validateKey("a".repeat(STORAGE_KEY_MAX_BYTES)).success
    ).toBe(true)
    expect(
      storageValidator.validateKey("a".repeat(STORAGE_KEY_MAX_BYTES + 1))
        .success
    ).toBe(false)
    // 513 « é » = 1026 octets.
    expect(storageValidator.validateKey("é".repeat(513)).success).toBe(false)
    expect(storageValidator.validateKey("é".repeat(512)).success).toBe(true)
  })

  test("refuse ce qui n'est pas du texte", () => {
    for (const key of [undefined, null, 42, {}]) {
      expect(storageValidator.validateKey(key).success).toBe(false)
    }
  })
})

describe("validateKeys", () => {
  test("accepte une liste de clés valides, dans l'ordre", () => {
    const result = storageValidator.validateKeys(["b.jpg", "a/c.png", "a.jpg"])

    expect(result.success).toBe(true)
    expect(result.data).toEqual(["b.jpg", "a/c.png", "a.jpg"])
  })

  test("une clé répétée ne compte qu'une fois : la première place gagne", () => {
    const result = storageValidator.validateKeys(["a", "b", "a", "c", "b"])

    expect(result.data).toEqual(["a", "b", "c"])
  })

  test("refuse une liste vide, ou qui n'est pas une liste", () => {
    expect(storageValidator.validateKeys([]).success).toBe(false)
    for (const keys of [undefined, null, "a.jpg", {}, 42, new Set(["a"])]) {
      expect(storageValidator.validateKeys(keys).success).toBe(false)
    }
  })

  test("une seule clé invalide refuse toute la demande, avec la raison de la clé", () => {
    for (const keys of [
      ["a.jpg", "../secret"],
      ["a.jpg", ""],
      ["a.jpg", "/b.jpg"],
      ["a.jpg", " b.jpg"],
      ["a.jpg", 42],
      ["a.jpg", null],
    ]) {
      expect(storageValidator.validateKeys(keys).success).toBe(false)
    }
    const result = storageValidator.validateKeys(["a.jpg", "../secret"])
    expect(result.error?.issues[0]?.message).toBe(
      "La clé du fichier ne contient ni segment vide, ni « . », ni « .. »."
    )
  })

  test("accepte beaucoup de clés : le service découpe en lots, il n'y a pas de plafond ici", () => {
    const keys = Array.from({ length: 5000 }, (_, index) => `k/${index}.jpg`)

    expect(storageValidator.validateKeys(keys).data).toHaveLength(5000)
  })
})

describe("validateExistsKeys", () => {
  test("accepte des clés valides et retire les doublons (la première place gagne)", () => {
    const result = storageValidator.validateExistsKeys([
      "b.jpg",
      "a/c.png",
      "b.jpg",
    ])
    expect(result.success).toBe(true)
    expect(result.data).toEqual(["b.jpg", "a/c.png"])
  })

  test("refuse une liste vide, avec le message de la vérification", () => {
    const result = storageValidator.validateExistsKeys([])
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toBe(
      "Indiquez au moins un fichier à vérifier."
    )
  })

  test("une clé invalide refuse toute la demande", () => {
    expect(
      storageValidator.validateExistsKeys(["a.jpg", "../secret"]).success
    ).toBe(false)
    expect(storageValidator.validateExistsKeys(["/a"]).success).toBe(false)
  })
})

describe("validatePutMany", () => {
  test("accepte une liste de fichiers valides, dans l'ordre, avec le type par défaut de chacun", () => {
    const result = storageValidator.validatePutMany([
      { key: "b.jpg", body: "bb", contentType: "image/jpeg" },
      { key: "a/c.txt", body: new Uint8Array([1, 2]) },
    ])

    expect(result.success).toBe(true)
    expect(result.data?.map((object) => object.key)).toEqual([
      "b.jpg",
      "a/c.txt",
    ])
    expect(result.data?.[0].contentType).toBe("image/jpeg")
    expect(result.data?.[1].contentType).toBe(STORAGE_DEFAULT_CONTENT_TYPE)
  })

  test("refuse une liste vide, ou qui n'est pas une liste", () => {
    expect(storageValidator.validatePutMany([]).success).toBe(false)
    for (const dtos of [undefined, null, "a.jpg", {}, 42]) {
      expect(storageValidator.validatePutMany(dtos).success).toBe(false)
    }
  })

  test("deux fichiers de même clé sont refusés : on ne devine pas lequel garder", () => {
    const result = storageValidator.validatePutMany([
      { key: "a.jpg", body: "un" },
      { key: "b.jpg", body: "deux" },
      { key: "a.jpg", body: "trois" },
    ])

    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe(
      "Deux fichiers portent la même clé."
    )
  })

  test("un seul fichier invalide refuse toute la demande, avec la raison de ce fichier", () => {
    for (const dtos of [
      [
        { key: "a.jpg", body: "x" },
        { key: "../b", body: "x" },
      ],
      [
        { key: "a.jpg", body: "x" },
        { key: "b", body: 42 },
      ],
      [
        { key: "a.jpg", body: "x" },
        { key: "b", body: "x", contentType: "?" },
      ],
      [{ key: "a.jpg", body: "x" }, { body: "sans clé" }],
      [{ key: "a.jpg", body: "x" }, null],
    ]) {
      expect(storageValidator.validatePutMany(dtos).success).toBe(false)
    }

    const tooBig = storageValidator.validatePutMany([
      { key: "a.jpg", body: "x" },
      { key: "gros", body: new Uint8Array(STORAGE_PUT_MAX_SIZE + 1) },
    ])
    expect(tooBig.error?.issues[0]?.message).toMatch(/25 Mo/)
  })

  test("le plafond de 25 Mo vaut pour chaque fichier, pas pour le total", () => {
    const quarter = new Uint8Array(STORAGE_PUT_MAX_SIZE)

    expect(
      storageValidator.validatePutMany([
        { key: "a", body: quarter },
        { key: "b", body: quarter },
      ]).success
    ).toBe(true)
  })
})

describe("validatePut", () => {
  test("du texte ou des octets, avec un type par défaut", () => {
    const text = storageValidator.validatePut({ key: "a.txt", body: "bonjour" })
    expect(text).toMatchObject({
      success: true,
      data: { contentType: STORAGE_DEFAULT_CONTENT_TYPE },
    })
    expect(
      storageValidator.validatePut({ key: "a.bin", body: Buffer.from([1, 2]) })
        .success
    ).toBe(true)
    expect(
      storageValidator.validatePut({ key: "a.bin", body: new Uint8Array(3) })
        .success
    ).toBe(true)
  })

  test("garde le type de contenu donné, paramètres compris", () => {
    for (const contentType of [
      "image/jpeg",
      "text/plain; charset=utf-8",
      "application/vnd.api+json",
    ]) {
      const result = storageValidator.validatePut({
        key: "a",
        body: "x",
        contentType,
      })
      expect(result.data?.contentType).toBe(contentType)
    }
  })

  test("refuse un type de contenu mal formé", () => {
    for (const contentType of [
      "image",
      "image/",
      "/jpeg",
      "image jpeg",
      "image/jpeg;",
      "",
    ]) {
      expect(
        storageValidator.validatePut({ key: "a", body: "x", contentType })
          .success
      ).toBe(false)
    }
  })

  test("refuse un corps qui n'est ni du texte ni des octets, ou absent", () => {
    for (const body of [undefined, null, 42, {}, [1, 2], new Blob(["x"])]) {
      expect(storageValidator.validatePut({ key: "a", body }).success).toBe(
        false
      )
    }
  })

  test("refuse un fichier de plus de 25 Mo et renvoie vers l'URL pré-signée ; 25 Mo pile passent", () => {
    const tooBig = storageValidator.validatePut({
      key: "a.bin",
      body: new Uint8Array(STORAGE_PUT_MAX_SIZE + 1),
    })
    expect(tooBig.success).toBe(false)
    expect(tooBig.error?.issues[0].message).toMatch(/pré-signée/)
    expect(
      storageValidator.validatePut({
        key: "a.bin",
        body: new Uint8Array(STORAGE_PUT_MAX_SIZE),
      }).success
    ).toBe(true)
  })

  test("le poids d'un texte se compte en octets UTF-8, pas en caractères", () => {
    // 13,2 millions de « é » : moins de 26 214 400 caractères, mais 26,4 millions d'octets (2 chacun).
    expect(
      storageValidator.validatePut({
        key: "a.txt",
        body: "é".repeat(13_200_000),
      }).success
    ).toBe(false)
    expect(
      storageValidator.validatePut({
        key: "a.txt",
        body: "é".repeat(13_000_000),
      }).success
    ).toBe(true)
  })

  test("refuse une clé invalide", () => {
    expect(
      storageValidator.validatePut({ key: "../a", body: "x" }).success
    ).toBe(false)
  })
})

describe("validatePresign", () => {
  test("un envoi ou une lecture, valable 15 minutes par défaut", () => {
    for (const operation of ["upload", "download"] as const) {
      expect(
        storageValidator.validatePresign({ key: "a.jpg", operation })
      ).toMatchObject({
        success: true,
        data: { operation, expiresIn: STORAGE_PRESIGN_DEFAULT_EXPIRES },
      })
    }
    expect(STORAGE_PRESIGN_DEFAULT_EXPIRES).toBe(900)
  })

  test("refuse une opération inconnue (le GET et le PUT ne sont pas les noms du service)", () => {
    for (const operation of ["get", "put", "delete", "", undefined]) {
      expect(
        storageValidator.validatePresign({ key: "a", operation }).success
      ).toBe(false)
    }
  })

  test("la durée : de 1 seconde à 7 jours, en secondes entières", () => {
    const ok = (expiresIn: number) =>
      storageValidator.validatePresign({
        key: "a",
        operation: "download",
        expiresIn,
      }).success
    expect(ok(1)).toBe(true)
    expect(ok(STORAGE_PRESIGN_MAX_EXPIRES)).toBe(true)
    expect(ok(0)).toBe(false)
    expect(ok(-5)).toBe(false)
    expect(ok(STORAGE_PRESIGN_MAX_EXPIRES + 1)).toBe(false)
    expect(ok(1.5)).toBe(false)
    expect(ok(Number.NaN)).toBe(false)
  })

  test("le type de contenu se signe pour un envoi seulement", () => {
    expect(
      storageValidator.validatePresign({
        key: "a",
        operation: "upload",
        contentType: "image/png",
      }).success
    ).toBe(true)
    const download = storageValidator.validatePresign({
      key: "a",
      operation: "download",
      contentType: "image/png",
    })
    expect(download.success).toBe(false)
    expect(download.error?.issues[0].path).toEqual(["contentType"])
  })

  test("refuse une clé invalide", () => {
    expect(
      storageValidator.validatePresign({ key: "/a", operation: "download" })
        .success
    ).toBe(false)
  })
})

describe("validateClear et validateDeleteBucket", () => {
  const validators = [
    ["validateClear", storageValidator.validateClear],
    ["validateDeleteBucket", storageValidator.validateDeleteBucket],
  ] as const

  test.each(validators)(
    "%s : le nom du bucket est exigé, jamais deviné",
    (_name, validate) => {
      expect(validate({}).success).toBe(false)
      expect(validate({ bucket: undefined }).success).toBe(false)
      expect(validate(undefined).success).toBe(false)
    }
  )

  test.each(validators)(
    "%s : un nom de bucket S3 valide",
    (_name, validate) => {
      for (const bucket of [
        "dynasty8",
        "dynasty-8.medias",
        "abc",
        "a".repeat(63),
        "1abc9",
      ]) {
        expect(validate({ bucket }).success).toBe(true)
      }
    }
  )

  test.each(validators)(
    "%s : refuse un nom hors règles S3",
    (_name, validate) => {
      for (const bucket of [
        "ab",
        "a".repeat(64),
        "Dynasty",
        "-dynasty",
        "dynasty-",
        "dyna_sty",
        "dyna sty",
        ".dynasty",
        "",
      ]) {
        expect(validate({ bucket }).success).toBe(false)
      }
    }
  )
})

describe("validateRange", () => {
  test("accepte une plage fermée, ouverte ou en suffixe", () => {
    for (const range of [
      "bytes=0-1023",
      "bytes=5-5",
      "bytes=1024-",
      "bytes=-500",
      "bytes=0-",
    ]) {
      expect(storageValidator.validateRange(range).success).toBe(true)
    }
  })

  test("refuse une autre unité, plusieurs plages, une fin avant son début ou un texte quelconque", () => {
    for (const range of [
      "items=0-10",
      "bytes=0-1,5-9",
      "bytes=10-5",
      "bytes=",
      "bytes=-",
      "bytes=a-b",
      "bytes=0-1023 ",
      "0-1023",
      "",
    ]) {
      expect(storageValidator.validateRange(range).success).toBe(false)
    }
  })
})

describe("validateRead", () => {
  test("une clé seule lit le fichier entier ; avec une plage, un morceau", () => {
    expect(
      storageValidator.validateRead({ key: "photos/a.mp4" })
    ).toMatchObject({ success: true, data: { key: "photos/a.mp4" } })
    expect(
      storageValidator.validateRead({
        key: "photos/a.mp4",
        range: "bytes=0-1023",
      })
    ).toMatchObject({ success: true, data: { range: "bytes=0-1023" } })
  })

  test("refuse une clé hors règle et une plage invalide", () => {
    expect(storageValidator.validateRead({ key: "../a" }).success).toBe(false)
    expect(
      storageValidator.validateRead({ key: "a", range: "bytes=9-1" }).success
    ).toBe(false)
  })
})
