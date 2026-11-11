// @vitest-environment node
import { describe, expect, test } from "vitest"

import { S3_STORAGE_PREFIXES } from "@/core/storage"

import { UPLOAD_MAX_SIZE, UPLOAD_MIME_TYPES } from "../dto/schema"
import { uploadsValidator } from "../dto/validator"

const file = (
  content: BlobPart = "x",
  type = "image/jpeg",
  name = "photo.jpg"
) => new File([content], name, { type })

// Ce que la route passe au service : le fichier et son dossier de destination.
const received = (sent: unknown, prefix: unknown = "photos") => ({
  file: sent,
  prefix,
})

function messageOf(data: unknown) {
  const result = uploadsValidator.validateReceive(data)
  return result.success ? null : result.error.issues[0]?.message
}

describe("validateReceive", () => {
  test("accepte un WebP, comme un JPEG et un PNG", () => {
    expect(UPLOAD_MIME_TYPES["image/webp"]).toBe("webp")
    const sent = file("x", "image/webp", "salon.webp")
    const result = uploadsValidator.validateReceive(received(sent))
    expect(result.success).toBe(true)
    expect(result.data?.file).toBe(sent)
  })

  test("accepte chaque format de la liste, et rend le fichier tel quel", () => {
    for (const type of Object.keys(UPLOAD_MIME_TYPES)) {
      const sent = file("x", type)
      const result = uploadsValidator.validateReceive(received(sent))
      expect(result.success).toBe(true)
      expect(result.data?.file).toBe(sent)
    }
  })

  test("accepte un fichier de la taille maximale, refuse un octet de plus", () => {
    expect(
      uploadsValidator.validateReceive(
        received(file(new Uint8Array(UPLOAD_MAX_SIZE)))
      ).success
    ).toBe(true)
    expect(messageOf(received(file(new Uint8Array(UPLOAD_MAX_SIZE + 1))))).toBe(
      "Le fichier dépasse 5 Mo."
    )
  })

  test("ignore les autres champs du formulaire (Uppy envoie « name » et « type »)", () => {
    const result = uploadsValidator.validateReceive({
      ...received(file()),
      name: "photo.jpg",
      type: "image/jpeg",
    })
    expect(result.success).toBe(true)
    expect(result.data).toEqual({ file: expect.any(File), prefix: "photos" })
  })

  test("refuse l'absence de fichier, ou un champ « file » qui est du texte", () => {
    for (const data of [
      { prefix: "photos" },
      received(undefined),
      received("photo.jpg"),
      received(null),
      null,
      "photo.jpg",
    ]) {
      expect(messageOf(data)).toBe("Aucun fichier reçu.")
    }
  })

  test("refuse un fichier vide", () => {
    expect(messageOf(received(file("")))).toBe("Le fichier est vide.")
  })

  test("refuse un format hors liste, quel que soit le nom du fichier", () => {
    const refused = "Format non accepté : JPG, PNG, WebP ou AVIF."
    for (const [type, name] of [
      ["image/gif", "photo.gif"],
      ["image/svg+xml", "photo.svg"],
      ["application/pdf", "contrat.pdf"],
      ["text/html", "photo.jpg"],
      ["", "photo.jpg"],
    ]) {
      expect(messageOf(received(file("x", type, name)))).toBe(refused)
    }
  })

  test("juge le type annoncé, pas l'extension du nom : « photo.png » en text/plain est refusé", () => {
    expect(messageOf(received(file("x", "text/plain", "photo.png")))).toBe(
      "Format non accepté : JPG, PNG, WebP ou AVIF."
    )
  })

  test("ne cite que la première raison d'un refus (vide avant format)", () => {
    expect(messageOf(received(file("", "image/gif")))).toBe(
      "Le fichier est vide."
    )
  })
})

describe("validateReceive — dossier de destination (prefix)", () => {
  test("accepte chaque valeur de S3_STORAGE_PREFIXES, et la rend telle quelle", () => {
    for (const prefix of Object.values(S3_STORAGE_PREFIXES)) {
      const result = uploadsValidator.validateReceive(received(file(), prefix))
      expect(result.success).toBe(true)
      expect(result.data?.prefix).toBe(prefix)
    }
  })

  test("accepte les dossiers des photos de décorateur, de bien et d'employé", () => {
    for (const prefix of [
      "photos/decorators",
      "photos/properties",
      "photos/employees",
    ]) {
      const result = uploadsValidator.validateReceive(received(file(), prefix))
      expect(result.success).toBe(true)
      expect(result.data?.prefix).toBe(prefix)
    }
  })

  test("le dossier est obligatoire", () => {
    for (const data of [
      { file: file() },
      { file: file(), prefix: undefined },
    ]) {
      expect(messageOf(data)).toBe("Dossier de stockage manquant.")
    }
  })

  test("refuse un dossier qui n'est pas dans la liste (jamais un texte libre dans une clé de stockage)", () => {
    for (const prefix of [
      "",
      "photo",
      "Photos",
      " photos",
      "photos/",
      "photos/../documents",
      "photos/clients",
      "photos/decorators/",
      "photos/decorators/2026",
      "photos//decorators",
      "Photos/Decorators",
      "decorators",
      "../photos",
      "/photos",
      "pictures",
      "*",
      5,
      null,
      ["photos"],
      { prefix: "photos" },
    ]) {
      expect(messageOf(received(file(), prefix))).toBe(
        "Dossier de stockage inconnu."
      )
    }
  })

  test("le fichier est contrôlé avant le dossier : sa raison passe en premier", () => {
    expect(messageOf(received(file(""), "inconnu"))).toBe(
      "Le fichier est vide."
    )
  })
})
