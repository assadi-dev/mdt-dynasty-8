// @vitest-environment node
import { NextRequest } from "next/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { S3_STORAGE_PREFIXES } from "@/core/storage"
import { MediasServicesImpl } from "@/features/medias/services"
import { StorageServicesImpl } from "@/features/storage/services"
import { UploadPicturesResultSchema } from "@/features/uploads/dto/schema"
import { ERROR_REASON, ValidationError } from "@/lib/errors"

import { POST } from "../upload/pictures/route"

// La route envoie les photos sur S3 par `StorageServicesImpl.putMany` : le service est simulé, on vérifie ce
// que la route lui passe (clés, octets, type) et ce qu'elle répond.
vi.mock("@/features/storage/services", () => ({
  StorageServicesImpl: { putMany: vi.fn(), removeMany: vi.fn() },
}))

// Les lignes `medias` se créent par `MediasServicesImpl.create` : simulé lui aussi (le vrai service lit la
// session et la base), on vérifie pour quels fichiers la route le demande.
vi.mock("@/features/medias/services", () => ({
  MediasServicesImpl: { create: vi.fn(), deleteManyByKeys: vi.fn() },
}))

const storage = vi.mocked(StorageServicesImpl)
const medias = vi.mocked(MediasServicesImpl)

const STAMP = new Date("2026-10-20T10:00:00Z").getTime()
const PICTURES = S3_STORAGE_PREFIXES.pictures

type PutManyArgs = Parameters<typeof StorageServicesImpl.putMany>[0]

const upload = (
  body: BodyInit | null,
  {
    headers,
    query = `?prefix=${PICTURES}`,
  }: { headers?: HeadersInit; query?: string } = {}
) =>
  new NextRequest(`http://localhost/api/v1/upload/pictures${query}`, {
    method: "POST",
    body,
    headers,
  })

function formWith(entries: [string, string | File][]) {
  const form = new FormData()
  for (const [name, value] of entries) form.append(name, value)
  return form
}

const picture = (name: string, type = "image/jpeg", content = "x") =>
  new File([content], name, { type })

// Ce que rend `putMany` quand tout passe : un objet écrit par fichier.
function storedAll(objects: PutManyArgs) {
  return {
    success: objects.map((object) => ({
      bucket: "dynasty8-test",
      key: object.key,
      size: 1,
      contentType: object.contentType ?? "application/octet-stream",
      etag: null,
    })),
    fail: [],
  }
}

const sentObjects = () =>
  storage.putMany.mock.calls[0][0] as unknown as {
    key: string
    body: Uint8Array
    contentType: string
  }[]

beforeEach(() => {
  vi.resetAllMocks()
  // Seule l'horloge est simulée : la lecture du formulaire a besoin des vraies minuteries.
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(STAMP)
  vi.spyOn(console, "error").mockImplementation(() => {})
  storage.putMany.mockImplementation(async (objects) => storedAll(objects))
  medias.create.mockImplementation(async (dto) => ({
    id: `media-${dto.key}`,
    originalName: dto.originalName,
    size: dto.size,
    mimetype: dto.mimetype,
    extension: dto.extension,
    key: dto.key,
    createdAt: new Date(),
    updatedAt: new Date(),
  }))
})

afterEach(() => {
  vi.useRealTimers()
})

describe("POST /upload/pictures", () => {
  test("un fichier : putMany reçoit sa clé « photos/{ms}.jpg », ses octets et son type ; la réponse 201 le décrit", async () => {
    const response = await POST(
      upload(
        formWith([["file", picture("Mon Salon.JPG", "image/jpeg", "abc")]])
      )
    )

    expect(response.status).toBe(201)
    expect(storage.putMany).toHaveBeenCalledTimes(1)
    const [object] = sentObjects()
    expect(object.key).toBe(`photos/${STAMP}.jpg`)
    expect(object.contentType).toBe("image/jpeg")
    expect(Buffer.from(object.body).toString()).toBe("abc")
    expect(await response.json()).toEqual({
      success: [
        {
          // L'id du média créé pour ce fichier : celui qu'une photo de bien attend.
          id: `media-photos/${STAMP}.jpg`,
          key: `photos/${STAMP}.jpg`,
          originalName: "Mon Salon.JPG",
          size: 3,
          contentType: "image/jpeg",
          extension: "jpg",
        },
      ],
      fail: [],
    })
  })

  test("une photo de décorateur : la clé est « photos/decorators/{ms}.jpg », sur S3 comme dans la ligne `medias`", async () => {
    const response = await POST(
      upload(formWith([["file", picture("rose.jpg", "image/jpeg", "abc")]]), {
        query: `?prefix=${S3_STORAGE_PREFIXES.decoratorPictures}`,
      })
    )

    expect(response.status).toBe(201)
    expect(sentObjects()[0].key).toBe(`photos/decorators/${STAMP}.jpg`)
    expect(medias.create).toHaveBeenCalledWith(
      expect.objectContaining({ key: `photos/decorators/${STAMP}.jpg` })
    )
    expect((await response.json()).success[0]).toMatchObject({
      id: `media-photos/decorators/${STAMP}.jpg`,
      key: `photos/decorators/${STAMP}.jpg`,
    })
  })

  test("une photo de profil d'employé : la clé est « photos/employees/{ms}.webp », sur S3 comme dans la ligne `medias`", async () => {
    const response = await POST(
      upload(formWith([["file", picture("profil.webp", "image/webp")]]), {
        query: `?prefix=${S3_STORAGE_PREFIXES.employeesPictures}`,
      })
    )

    expect(response.status).toBe(201)
    expect(sentObjects()[0].key).toBe(`photos/employees/${STAMP}.webp`)
    expect(medias.create).toHaveBeenCalledWith(
      expect.objectContaining({ key: `photos/employees/${STAMP}.webp` })
    )
  })

  test("une photo de bien : la clé est « photos/properties/{ms}.png », dans son dossier à elle", async () => {
    const response = await POST(
      upload(formWith([["file", picture("salon.png", "image/png")]]), {
        query: `?prefix=${S3_STORAGE_PREFIXES.propertyPictures}`,
      })
    )

    expect(response.status).toBe(201)
    expect(sentObjects()[0].key).toBe(`photos/properties/${STAMP}.png`)
    expect(medias.create).toHaveBeenCalledWith(
      expect.objectContaining({ key: `photos/properties/${STAMP}.png` })
    )
  })

  test("plusieurs fichiers d'un même dossier gardent chacun leur clé, sans sortir du dossier", async () => {
    const response = await POST(
      upload(
        formWith([
          ["file", picture("a.jpg", "image/jpeg")],
          ["file", picture("b.png", "image/png")],
        ]),
        { query: `?prefix=${S3_STORAGE_PREFIXES.propertyPictures}` }
      )
    )

    expect(response.status).toBe(201)
    expect(sentObjects().map((object) => object.key)).toEqual([
      `photos/properties/${STAMP}.jpg`,
      `photos/properties/${STAMP + 1}.png`,
    ])
  })

  test("plusieurs fichiers, quel que soit le nom de leur champ : une seule demande à putMany, dans l'ordre, chacun avec sa clé", async () => {
    const response = await POST(
      upload(
        formWith([
          ["name", "ignoré : un champ texte"],
          ["file", picture("a.jpg", "image/jpeg", "aa")],
          ["files[]", picture("b.png", "image/png", "bbb")],
          ["files[]", picture("c.webp", "image/webp", "c")],
        ])
      )
    )

    expect(response.status).toBe(201)
    expect(storage.putMany).toHaveBeenCalledTimes(1)
    const objects = sentObjects()
    expect(objects.map((object) => object.key)).toEqual([
      `photos/${STAMP}.jpg`,
      `photos/${STAMP + 1}.png`,
      `photos/${STAMP + 2}.webp`,
    ])
    expect(objects.map((object) => object.contentType)).toEqual([
      "image/jpeg",
      "image/png",
      "image/webp",
    ])
    const body = await response.json()
    expect(
      body.success.map((entry: { originalName: string }) => entry.originalName)
    ).toEqual(["a.jpg", "b.png", "c.webp"])
    expect(body.success.map((entry: { size: number }) => entry.size)).toEqual([
      2, 3, 1,
    ])
    expect(body.fail).toEqual([])
  })

  test("deux fichiers de même format dans la même milliseconde n'ont jamais la même clé (putMany refuserait la demande)", async () => {
    await POST(
      upload(
        formWith([
          ["file", picture("un.jpg")],
          ["file", picture("deux.jpg")],
          ["file", picture("trois.jpg")],
        ])
      )
    )

    const keys = sentObjects().map((object) => object.key)
    expect(new Set(keys).size).toBe(3)
  })

  test("un fichier que le stockage refuse est en `fail` avec son nom d'origine ; les autres sont rendus", async () => {
    storage.putMany.mockImplementation(async (objects) => {
      const [first, second] = objects
      return {
        ...storedAll([first]),
        fail: [
          { id: second.key, reason: "Impossible d'enregistrer le fichier." },
        ],
      }
    })

    const response = await POST(
      upload(
        formWith([
          ["file", picture("bon.jpg")],
          ["file", picture("refuse.png", "image/png")],
        ])
      )
    )

    expect(response.status).toBe(201)
    const body = await response.json()
    expect(body.success).toHaveLength(1)
    expect(body.success[0].originalName).toBe("bon.jpg")
    expect(body.fail).toEqual([
      {
        id: `photos/${STAMP + 1}.png`,
        reason: "Impossible d'enregistrer le fichier.",
        originalName: "refuse.png",
      },
    ])
  })

  test("une ligne `medias` par fichier écrit, avec sa clé et ses métadonnées", async () => {
    await POST(
      upload(
        formWith([
          ["file", picture("Salon.JPG")],
          ["file", picture("cuisine.png", "image/png", "xyz")],
        ])
      )
    )

    expect(medias.create).toHaveBeenCalledTimes(2)
    expect(medias.create).toHaveBeenNthCalledWith(1, {
      key: `photos/${STAMP}.jpg`,
      originalName: "Salon.JPG",
      mimetype: "image/jpeg",
      size: 1,
      extension: "jpg",
    })
    expect(medias.create).toHaveBeenNthCalledWith(2, {
      key: `photos/${STAMP + 1}.png`,
      originalName: "cuisine.png",
      mimetype: "image/png",
      size: 3,
      extension: "png",
    })
  })

  test("un fichier que le stockage refuse n'a pas de ligne `medias` : seul le fichier écrit en reçoit une", async () => {
    storage.putMany.mockImplementation(async (objects) => {
      const [first, second] = objects
      return {
        ...storedAll([first]),
        fail: [
          { id: second.key, reason: "Impossible d'enregistrer le fichier." },
        ],
      }
    })

    await POST(
      upload(
        formWith([
          ["file", picture("bon.jpg")],
          ["file", picture("refuse.png", "image/png")],
        ])
      )
    )

    expect(medias.create).toHaveBeenCalledTimes(1)
    expect(medias.create).toHaveBeenCalledWith(
      expect.objectContaining({ key: `photos/${STAMP}.jpg` })
    )
    expect(medias.create).not.toHaveBeenCalledWith(
      expect.objectContaining({ key: `photos/${STAMP + 1}.png` })
    )
  })

  test("tous les fichiers refusés par le stockage : aucune ligne `medias`, la réponse liste les échecs", async () => {
    storage.putMany.mockImplementation(async (objects) => ({
      success: [],
      fail: objects.map((object) => ({
        id: object.key,
        reason: "Impossible d'enregistrer le fichier.",
      })),
    }))

    const response = await POST(
      upload(
        formWith([
          ["file", picture("a.jpg")],
          ["file", picture("b.jpg")],
        ])
      )
    )

    expect(response.status).toBe(201)
    const body = await response.json()
    expect(body.success).toEqual([])
    expect(body.fail).toHaveLength(2)
    expect(medias.create).not.toHaveBeenCalled()
  })

  test("la réponse respecte le contrat partagé avec le front, et chaque fichier écrit porte l'id de son média", async () => {
    const response = await POST(
      upload(
        formWith([
          ["file", picture("a.jpg")],
          ["file", picture("b.png", "image/png")],
        ])
      )
    )

    const body = UploadPicturesResultSchema.parse(await response.json())
    expect(body.success.map(({ id, key }) => [id, key])).toEqual([
      [`media-photos/${STAMP}.jpg`, `photos/${STAMP}.jpg`],
      [`media-photos/${STAMP + 1}.png`, `photos/${STAMP + 1}.png`],
    ])
  })

  test("un fichier écrit dont la ligne `medias` échoue n'est pas un succès : retiré du stockage et rendu en `fail`", async () => {
    medias.create.mockImplementation(async (dto) => {
      if (dto.originalName === "sans-ligne.png") {
        throw new Error("Authentification requise.")
      }
      return {
        id: `media-${dto.key}`,
        originalName: dto.originalName,
        size: dto.size,
        mimetype: dto.mimetype,
        extension: dto.extension,
        key: dto.key,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    })
    storage.removeMany.mockResolvedValue({
      success: [`photos/${STAMP + 1}.png`],
      fail: [],
    })

    const response = await POST(
      upload(
        formWith([
          ["file", picture("bon.jpg")],
          ["file", picture("sans-ligne.png", "image/png")],
        ])
      )
    )

    expect(response.status).toBe(201)
    const body = UploadPicturesResultSchema.parse(await response.json())
    expect(body.success.map(({ originalName }) => originalName)).toEqual([
      "bon.jpg",
    ])
    expect(body.fail).toEqual([
      {
        id: `photos/${STAMP + 1}.png`,
        reason: "Impossible d'enregistrer le fichier.",
        originalName: "sans-ligne.png",
      },
    ])
    // Seul le fichier sans ligne quitte le stockage.
    expect(storage.removeMany).toHaveBeenCalledTimes(1)
    expect(storage.removeMany).toHaveBeenCalledWith([`photos/${STAMP + 1}.png`])
  })

  test("aucune ligne créée (pas de session) : rien en succès, tous les fichiers retirés du stockage", async () => {
    medias.create.mockRejectedValue(new Error("Authentification requise."))
    storage.removeMany.mockResolvedValue({ success: [], fail: [] })

    const response = await POST(
      upload(
        formWith([
          ["file", picture("a.jpg")],
          ["file", picture("b.jpg")],
        ])
      )
    )

    const body = UploadPicturesResultSchema.parse(await response.json())
    expect(body.success).toEqual([])
    expect(body.fail).toHaveLength(2)
    expect(storage.removeMany).toHaveBeenCalledWith([
      `photos/${STAMP}.jpg`,
      `photos/${STAMP + 1}.jpg`,
    ])
  })

  test("un retrait du stockage qui échoue ne fait pas échouer la réponse : le fichier est quand même rendu en `fail`", async () => {
    medias.create.mockRejectedValue(new Error("Base en panne."))
    storage.removeMany.mockRejectedValue(new Error("Stockage en panne."))

    const response = await POST(upload(formWith([["file", picture("a.jpg")]])))

    expect(response.status).toBe(201)
    const body = UploadPicturesResultSchema.parse(await response.json())
    expect(body.success).toEqual([])
    expect(body.fail).toEqual([
      {
        id: `photos/${STAMP}.jpg`,
        reason: "Impossible d'enregistrer le fichier.",
        originalName: "a.jpg",
      },
    ])
  })

  test("un format hors liste refuse toute la demande, même si les autres fichiers sont bons : rien n'est envoyé", async () => {
    const response = await POST(
      upload(
        formWith([
          ["file", picture("bon.jpg")],
          ["file", picture("anim.gif", "image/gif")],
        ])
      )
    )

    expect(response.status).toBe(400)
    expect((await response.json()).message).toBe(
      "Format non accepté (JPG, PNG, WEBP, AVIF)."
    )
    expect(storage.putMany).not.toHaveBeenCalled()
  })

  test("le format se juge sur le type annoncé, pas sur l'extension du nom", async () => {
    const response = await POST(
      upload(
        formWith([["file", picture("photo.png", "text/html", "<script>")]])
      )
    )

    expect(response.status).toBe(400)
    expect(storage.putMany).not.toHaveBeenCalled()
  })

  test("un dossier manquant ou hors de S3_STORAGE_PREFIXES répond 400 : rien n'est envoyé", async () => {
    for (const [query, message] of [
      ["", "Dossier de stockage manquant."],
      ["?prefix=", "Dossier de stockage manquant."],
      ["?prefix=photo", "Dossier de stockage inconnu."],
      ["?prefix=Photos", "Dossier de stockage inconnu."],
      ["?prefix=../etc", "Dossier de stockage inconnu."],
      ["?prefix=photos/../documents", "Dossier de stockage inconnu."],
      ["?prefix=admin", "Dossier de stockage inconnu."],
      // Seuls les sous-dossiers de la liste existent : pas de dossier libre sous « photos ».
      ["?prefix=photos/clients", "Dossier de stockage inconnu."],
      ["?prefix=photos/decorators/", "Dossier de stockage inconnu."],
      ["?prefix=photos/decorators/2026", "Dossier de stockage inconnu."],
      [
        "?prefix=photos/decorators/../properties",
        "Dossier de stockage inconnu.",
      ],
      ["?prefix=/photos/decorators", "Dossier de stockage inconnu."],
      ["?prefix=photos//decorators", "Dossier de stockage inconnu."],
      ["?prefix=Photos/Decorators", "Dossier de stockage inconnu."],
      ["?prefix=decorators", "Dossier de stockage inconnu."],
    ]) {
      const response = await POST(
        upload(formWith([["file", picture("a.jpg")]]), { query })
      )

      expect(response.status).toBe(400)
      expect((await response.json()).message).toBe(message)
    }
    expect(storage.putMany).not.toHaveBeenCalled()
  })

  test("chaque dossier de S3_STORAGE_PREFIXES est accepté et se retrouve en tête de la clé", async () => {
    for (const prefix of Object.values(S3_STORAGE_PREFIXES)) {
      storage.putMany.mockClear()
      const response = await POST(
        upload(formWith([["file", picture("a.jpg")]]), {
          query: `?prefix=${prefix}`,
        })
      )

      expect(response.status).toBe(201)
      expect(sentObjects()[0].key).toBe(`${prefix}/${STAMP}.jpg`)
      expect(medias.create).toHaveBeenLastCalledWith(
        expect.objectContaining({ key: `${prefix}/${STAMP}.jpg` })
      )
    }
  })

  test("les dossiers des photos de décorateur, de bien et d'employé sont ceux de la liste fermée", () => {
    expect(S3_STORAGE_PREFIXES.decoratorPictures).toBe("photos/decorators")
    expect(S3_STORAGE_PREFIXES.propertyPictures).toBe("photos/properties")
    expect(S3_STORAGE_PREFIXES.employeesPictures).toBe("photos/employees")
  })

  test("aucun fichier : la liste vide est passée à putMany, qui la refuse (400)", async () => {
    storage.putMany.mockRejectedValue(
      new ValidationError(
        new z.ZodError([
          {
            code: "custom",
            path: [],
            message: "Indiquez au moins un fichier à envoyer.",
          },
        ])
      )
    )

    const response = await POST(
      upload(formWith([["name", "seulement du texte"]]))
    )

    expect(storage.putMany).toHaveBeenCalledWith([])
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      message: "Indiquez au moins un fichier à envoyer.",
      reason: ERROR_REASON.validation,
    })
  })

  test("un corps qui n'est pas un formulaire répond 400, sans appeler le stockage", async () => {
    for (const request of [
      upload(JSON.stringify({ file: "x" }), {
        headers: { "Content-Type": "application/json" },
      }),
      upload("pas un formulaire", {
        headers: { "Content-Type": "text/plain" },
      }),
      upload(null),
    ]) {
      const response = await POST(request)
      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({
        message: "Corps de requête invalide.",
      })
    }
    expect(storage.putMany).not.toHaveBeenCalled()
  })

  test("une panne inattendue répond 500 sans en dire le détail", async () => {
    storage.putMany.mockRejectedValue(
      new Error("boom : s3://interne:9000/secret")
    )

    const response = await POST(upload(formWith([["file", picture("a.jpg")]])))

    expect(response.status).toBe(500)
    expect(JSON.stringify(await response.json())).not.toContain("interne")
  })
})
