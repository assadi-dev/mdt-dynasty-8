// @vitest-environment node
import { describe, expect, test } from "vitest"

import {
  CLIENT_DOCUMENT_MAX_FILES,
  CLIENT_DOCUMENT_MAX_SIZE,
  createClientDocumentsSchema,
} from "../dto/schema"
import { clientDocumentsValidator } from "../dto/validator"

const file = (name: string, type: string, size = 10) =>
  new File([new Uint8Array(size)], name, { type })

describe("validateCreate", () => {
  test.each([
    ["image/png", "a.png"],
    ["image/jpeg", "a.jpg"],
    ["image/webp", "a.webp"],
    ["image/avif", "a.avif"],
    ["application/pdf", "a.pdf"],
  ])("accepte %s", (type, name) => {
    const result = clientDocumentsValidator.validateCreate({
      file: file(name, type),
    })
    expect(result.success).toBe(true)
  })

  test("titre et description absents : chaînes vides", () => {
    const result = clientDocumentsValidator.validateCreate({
      file: file("a.pdf", "application/pdf"),
    })
    expect(result.success && result.data).toMatchObject({
      title: "",
      description: "",
    })
  })

  test("rogne le titre et la description", () => {
    const result = clientDocumentsValidator.validateCreate({
      file: file("a.pdf", "application/pdf"),
      title: "  Mandat  ",
      description: "  Signé  ",
    })
    expect(result.success && result.data).toMatchObject({
      title: "Mandat",
      description: "Signé",
    })
  })

  test("refuse un format hors liste (XLSX, GIF, SVG)", () => {
    for (const type of [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "image/gif",
      "image/svg+xml",
    ]) {
      const result = clientDocumentsValidator.validateCreate({
        file: file("a.bin", type),
      })
      expect(result.success).toBe(false)
      expect(!result.success && result.error.issues[0].message).toBe(
        "Format non accepté : PNG, JPG, WebP, AVIF ou PDF."
      )
    }
  })

  test("refuse plus de 5 Mo, accepte exactement 5 Mo", () => {
    const tooBig = clientDocumentsValidator.validateCreate({
      file: file("a.pdf", "application/pdf", CLIENT_DOCUMENT_MAX_SIZE + 1),
    })
    expect(!tooBig.success && tooBig.error.issues[0].message).toBe(
      "Le fichier dépasse 5 Mo."
    )
    expect(
      clientDocumentsValidator.validateCreate({
        file: file("a.pdf", "application/pdf", CLIENT_DOCUMENT_MAX_SIZE),
      }).success
    ).toBe(true)
  })

  test("refuse un fichier vide ou absent", () => {
    const empty = clientDocumentsValidator.validateCreate({
      file: file("a.pdf", "application/pdf", 0),
    })
    expect(!empty.success && empty.error.issues[0].message).toBe(
      "Le fichier est vide."
    )
    const missing = clientDocumentsValidator.validateCreate({})
    expect(!missing.success && missing.error.issues[0].message).toBe(
      "Choisissez un fichier."
    )
  })

  test("refuse un titre de plus de 120 caractères et une description de plus de 500", () => {
    const base = { file: file("a.pdf", "application/pdf") }
    expect(
      clientDocumentsValidator.validateCreate({
        ...base,
        title: "x".repeat(121),
      }).success
    ).toBe(false)
    expect(
      clientDocumentsValidator.validateCreate({
        ...base,
        description: "x".repeat(501),
      }).success
    ).toBe(false)
  })
})

describe("validateList", () => {
  test("défauts : page 1, 25 par page, récents d'abord", () => {
    const result = clientDocumentsValidator.validateList({})
    expect(result.success && result.data).toMatchObject({
      page: 1,
      pageSize: 25,
      search: "",
      orderBy: "createdAt",
      orderDirection: "desc",
    })
  })

  test("lit la query string en texte, refuse un tri inconnu", () => {
    const ok = clientDocumentsValidator.validateList({
      page: "2",
      pageSize: "5",
      orderBy: "title",
      orderDirection: "asc",
    })
    expect(ok.success && ok.data).toMatchObject({
      page: 2,
      pageSize: 5,
      orderBy: "title",
      orderDirection: "asc",
    })
    expect(
      clientDocumentsValidator.validateList({ orderBy: "size" }).success
    ).toBe(false)
  })
})

describe("createClientDocumentsSchema (le formulaire d'ajout multiple)", () => {
  const item = (name = "a.pdf") => ({ file: file(name, "application/pdf") })
  const parse = (count: number) =>
    createClientDocumentsSchema.safeParse({
      documents: Array.from({ length: count }, (_, i) => item(`f${i}.pdf`)),
    })

  test("la limite est de 10 fichiers", () => {
    expect(CLIENT_DOCUMENT_MAX_FILES).toBe(10)
  })

  test("accepte de 1 à 10 fichiers", () => {
    expect(parse(1).success).toBe(true)
    expect(parse(10).success).toBe(true)
  })

  test("refuse aucun fichier, avec son message", () => {
    const result = parse(0)
    expect(!result.success && result.error.issues[0].message).toBe(
      "Choisissez au moins un fichier."
    )
  })

  test("refuse plus de 10 fichiers, avec son message", () => {
    const result = parse(11)
    expect(!result.success && result.error.issues[0].message).toBe(
      "10 fichiers au plus."
    )
  })

  test("chaque fichier est validé : le rang du fichier refusé est dans le chemin de l'erreur", () => {
    const result = createClientDocumentsSchema.safeParse({
      documents: [item(), { file: file("a.gif", "image/gif") }],
    })
    expect(!result.success && result.error.issues[0].path).toEqual([
      "documents",
      1,
      "file",
    ])
  })

  test("titre et description facultatifs par fichier : chaînes vides par défaut", () => {
    const result = parse(1)
    expect(result.success && result.data.documents[0]).toMatchObject({
      title: "",
      description: "",
    })
  })
})
