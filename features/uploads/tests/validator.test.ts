// @vitest-environment node
import { describe, expect, test } from "vitest"

import { UPLOAD_MAX_SIZE, UPLOAD_MIME_TYPES } from "../dto/schema"
import { uploadsValidator } from "../dto/validator"

const file = (
  content: BlobPart = "x",
  type = "image/jpeg",
  name = "photo.jpg"
) => new File([content], name, { type })

function messageOf(data: unknown) {
  const result = uploadsValidator.validateReceive(data)
  return result.success ? null : result.error.issues[0]?.message
}

describe("validateReceive", () => {
  test("accepte un JPEG et un PNG, et rend le fichier tel quel", () => {
    for (const type of Object.keys(UPLOAD_MIME_TYPES)) {
      const sent = file("x", type)
      const result = uploadsValidator.validateReceive({ file: sent })
      expect(result.success).toBe(true)
      expect(result.data?.file).toBe(sent)
    }
  })

  test("accepte un fichier de la taille maximale, refuse un octet de plus", () => {
    expect(
      uploadsValidator.validateReceive({
        file: file(new Uint8Array(UPLOAD_MAX_SIZE)),
      }).success
    ).toBe(true)
    expect(messageOf({ file: file(new Uint8Array(UPLOAD_MAX_SIZE + 1)) })).toBe(
      "Le fichier dépasse 5 Mo."
    )
  })

  test("ignore les autres champs du formulaire (Uppy envoie « name » et « type »)", () => {
    const result = uploadsValidator.validateReceive({
      file: file(),
      name: "photo.jpg",
      type: "image/jpeg",
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ file: expect.any(File) })
  })

  test("refuse l'absence de fichier, ou un champ « file » qui est du texte", () => {
    for (const data of [
      {},
      { file: undefined },
      { file: "photo.jpg" },
      { file: null },
      null,
      "photo.jpg",
    ]) {
      expect(messageOf(data)).toBe("Aucun fichier reçu.")
    }
  })

  test("refuse un fichier vide", () => {
    expect(messageOf({ file: file("") })).toBe("Le fichier est vide.")
  })

  test("refuse un format hors liste, quel que soit le nom du fichier", () => {
    const refused = "Format non accepté : JPG ou PNG uniquement."
    for (const [type, name] of [
      ["image/gif", "photo.gif"],
      ["image/webp", "photo.webp"],
      ["application/pdf", "contrat.pdf"],
      ["text/html", "photo.jpg"],
      ["", "photo.jpg"],
    ]) {
      expect(messageOf({ file: file("x", type, name) })).toBe(refused)
    }
  })

  test("juge le type annoncé, pas l'extension du nom : « photo.png » en text/plain est refusé", () => {
    expect(messageOf({ file: file("x", "text/plain", "photo.png") })).toBe(
      "Format non accepté : JPG ou PNG uniquement."
    )
  })

  test("ne cite que la première raison d'un refus (vide avant format)", () => {
    expect(messageOf({ file: file("", "image/gif") })).toBe(
      "Le fichier est vide."
    )
  })
})
