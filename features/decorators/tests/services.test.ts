// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { BadRequest, NotFound } from "@/core/http/http-errors"
import type { DecoratorsSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { MediasServicesImpl } from "@/features/medias/services"
import { ForbiddenError, ValidationError } from "@/lib/errors"
import { toMediaUrl } from "@/lib/media-url"

import type { DecoratorRow } from "../entities/repository"
import { DecoratorsReadRepositoriesImpl } from "../repositories/read"
import { DecoratorsWriteRepositoriesImpl } from "../repositories/write"
import { DecoratorsServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn() },
}))
vi.mock("@/features/medias/services", () => ({
  MediasServicesImpl: { getById: vi.fn(), deleteWithFileByKey: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  DecoratorsReadRepositoriesImpl: {
    findById: vi.fn(),
    findPage: vi.fn(),
    findCatalogPage: vi.fn(),
    findLatest: vi.fn(),
    isPhoto: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  DecoratorsWriteRepositoriesImpl: {
    create: vi.fn(),
    update: vi.fn(),
    setPhoto: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const medias = vi.mocked(MediasServicesImpl)
const read = vi.mocked(DecoratorsReadRepositoriesImpl)
const write = vi.mocked(DecoratorsWriteRepositoriesImpl)

const saved: DecoratorsSqlInfer = {
  id: "decorator-id",
  firstName: "Rose",
  lastName: "De Bellombre",
  phone: "555-2901",
  email: "rosedebellombr@mail.fb",
  experience: "Amateur",
  averageCreationTime: "Quelques heures / Jours",
  decorationType: null,
  photoId: "media-id",
  createdAt: new Date("2026-10-28T10:00:00Z"),
  updatedAt: new Date("2026-10-29T09:00:00Z"),
  deletedAt: null,
}

const row: DecoratorRow = {
  decorator: saved,
  photoKey: "photos/decorators/1761643200000.webp",
}

const decorator = {
  id: "decorator-id",
  firstName: "Rose",
  lastName: "De Bellombre",
  phone: "555-2901",
  email: "rosedebellombr@mail.fb",
  experience: "Amateur",
  averageCreationTime: "Quelques heures / Jours",
  decorationType: "",
  photoId: "media-id",
  photoUrl: "/api/v1/media?key=photos%2Fdecorators%2F1761643200000.webp",
  createdAt: saved.createdAt,
  updatedAt: saved.updatedAt,
}

const image = (id: string, mimetype = "image/webp") =>
  ({
    id,
    key: `photos/decorators/${id}.webp`,
    mimetype,
  }) as never

beforeEach(() => {
  vi.resetAllMocks()
  accounts.requirePermission.mockResolvedValue({} as never)
})

// Chaque méthode réservée refuse avant de lire, d'écrire ou même de valider l'entrée.
describe.each([
  [
    "getById",
    "decorator:read",
    () => DecoratorsServicesImpl.getById("decorator-id"),
  ],
  [
    "create",
    "decorator:create",
    () =>
      DecoratorsServicesImpl.create({ firstName: "Rose", lastName: "Lyons" }),
  ],
  [
    "update",
    "decorator:update",
    () =>
      DecoratorsServicesImpl.update("decorator-id", { experience: "expert" }),
  ],
  [
    "updatePhoto",
    "decorator:update-photo",
    () => DecoratorsServicesImpl.updatePhoto("decorator-id", { photoId: null }),
  ],
  [
    "delete",
    "decorator:delete",
    () => DecoratorsServicesImpl.delete("decorator-id"),
  ],
  [
    "deleteMany",
    "decorator:delete",
    () => DecoratorsServicesImpl.deleteMany({ ids: ["decorator-id"] }),
  ],
] as const)("%s : contrôle d'accès", (_name, permission, call) => {
  test(`exige ${permission}`, async () => {
    await call().catch(() => undefined)
    expect(accounts.requirePermission).toHaveBeenCalledWith(permission)
  })

  test("un refus empêche toute lecture ou écriture", async () => {
    accounts.requirePermission.mockRejectedValue(new ForbiddenError(permission))
    await expect(call()).rejects.toBeInstanceOf(ForbiddenError)
    expect(read.findById).not.toHaveBeenCalled()
    for (const method of Object.values(write)) {
      expect(method).not.toHaveBeenCalled()
    }
  })
})

// Lecture publique dédiée au catalogue : la section « Les signatures » de l'accueil.
describe("latest", () => {
  test("est publique : aucune session ni permission n'est lue", async () => {
    read.findLatest.mockResolvedValue([row])
    await DecoratorsServicesImpl.latest()
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })

  test("lit les 8 derniers décorateurs en une seule requête", async () => {
    read.findLatest.mockResolvedValue([])
    await DecoratorsServicesImpl.latest()
    expect(read.findLatest).toHaveBeenCalledTimes(1)
    expect(read.findLatest).toHaveBeenCalledWith(8)
  })

  test("ne rend que l'id, le nom, le style et l'adresse de la photo : ni téléphone, ni email, ni expérience", async () => {
    read.findLatest.mockResolvedValue([
      { ...row, decorator: { ...saved, decorationType: "Classique revisité" } },
    ])

    const [latest] = await DecoratorsServicesImpl.latest()

    expect(latest).toEqual({
      id: "decorator-id",
      firstName: "Rose",
      lastName: "De Bellombre",
      decorationType: "Classique revisité",
      photoUrl: toMediaUrl("photos/decorators/1761643200000.webp"),
    })
    expect(Object.keys(latest).sort()).toEqual([
      "decorationType",
      "firstName",
      "id",
      "lastName",
      "photoUrl",
    ])
  })

  test("sans photo (ou si son média est supprimé) l'adresse est null ; sans style, le style est vide", async () => {
    read.findLatest.mockResolvedValue([
      { decorator: { ...saved, decorationType: null }, photoKey: null },
    ])

    expect(await DecoratorsServicesImpl.latest()).toEqual([
      {
        id: "decorator-id",
        firstName: "Rose",
        lastName: "De Bellombre",
        decorationType: "",
        photoUrl: null,
      },
    ])
  })

  test("garde l'ordre du repository (du plus récent au plus ancien) ; aucun décorateur : une liste vide", async () => {
    read.findLatest.mockResolvedValue([
      { ...row, decorator: { ...saved, id: "recent", firstName: "Léa" } },
      { ...row, decorator: { ...saved, id: "ancien", firstName: "Marcus" } },
    ])
    expect(
      (await DecoratorsServicesImpl.latest()).map((item) => item.id)
    ).toEqual(["recent", "ancien"])

    read.findLatest.mockResolvedValue([])
    expect(await DecoratorsServicesImpl.latest()).toEqual([])
  })
})

// Fenêtre d'un décorateur de la page `/decorators` : la fiche publique, coordonnées comprises, lue au clic.
describe("catalogDetail", () => {
  const ID = "6f1f9a6e-3c2b-4d6e-9c0a-1b2c3d4e5f60"

  test("est publique : aucune session ni permission n'est lue", async () => {
    read.findById.mockResolvedValue(row)
    await DecoratorsServicesImpl.catalogDetail(ID)
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })

  test("rend la projection publique et de quoi joindre le décorateur : téléphone, email, expérience, temps de création", async () => {
    read.findById.mockResolvedValue(row)

    expect(await DecoratorsServicesImpl.catalogDetail(ID)).toEqual({
      id: "decorator-id",
      firstName: "Rose",
      lastName: "De Bellombre",
      decorationType: "",
      photoUrl: toMediaUrl("photos/decorators/1761643200000.webp"),
      phone: "555-2901",
      email: "rosedebellombr@mail.fb",
      experience: "Amateur",
      averageCreationTime: "Quelques heures / Jours",
    })
    expect(read.findById).toHaveBeenCalledWith(ID)
  })

  test("ne rend ni l'id du média, ni les dates : rien au-delà de la fenêtre", async () => {
    read.findById.mockResolvedValue(row)
    const detail = await DecoratorsServicesImpl.catalogDetail(ID)
    expect(Object.keys(detail).sort()).toEqual([
      "averageCreationTime",
      "decorationType",
      "email",
      "experience",
      "firstName",
      "id",
      "lastName",
      "phone",
      "photoUrl",
    ])
  })

  test("les champs absents en base reviennent vides ; sans photo, l'adresse est null", async () => {
    read.findById.mockResolvedValue({
      decorator: {
        ...saved,
        phone: null,
        email: null,
        experience: null,
        averageCreationTime: null,
      },
      photoKey: null,
    })

    expect(await DecoratorsServicesImpl.catalogDetail(ID)).toMatchObject({
      phone: "",
      email: "",
      experience: "",
      averageCreationTime: "",
      photoUrl: null,
    })
  })

  test("un décorateur inconnu ou supprimé : NotFound", async () => {
    read.findById.mockResolvedValue(null)
    await expect(DecoratorsServicesImpl.catalogDetail(ID)).rejects.toThrow(
      NotFound
    )
  })

  test.each(["", "abc", "decorator-id", "../etc/passwd", "1", " "])(
    "un id qui n'est pas un UUID (%j) : NotFound sans lire la base",
    async (id) => {
      await expect(DecoratorsServicesImpl.catalogDetail(id)).rejects.toThrow(
        NotFound
      )
      expect(read.findById).not.toHaveBeenCalled()
    }
  )
})

// Lecture publique de la page `/decorators`.
describe("catalogCollections", () => {
  const PUBLIC_KEYS = [
    "decorationType",
    "firstName",
    "id",
    "lastName",
    "photoUrl",
  ]

  test("est publique : aucune session ni permission n'est lue", async () => {
    read.findCatalogPage.mockResolvedValue({ rows: [row], total: 1 })
    await DecoratorsServicesImpl.catalogCollections()
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })

  test("ne rend que la projection publique : ni téléphone, ni email, ni expérience", async () => {
    read.findCatalogPage.mockResolvedValue({ rows: [row], total: 1 })

    const { items } = await DecoratorsServicesImpl.catalogCollections()

    expect(items).toEqual([
      {
        id: "decorator-id",
        firstName: "Rose",
        lastName: "De Bellombre",
        decorationType: "",
        photoUrl: toMediaUrl("photos/decorators/1761643200000.webp"),
      },
    ])
    expect(Object.keys(items[0]).sort()).toEqual(PUBLIC_KEYS)
    expect(JSON.stringify(items)).not.toContain("555-2901")
    expect(JSON.stringify(items)).not.toContain("rosedebellombr@mail.fb")
  })

  test("sans photo (ou si son média est supprimé), l'adresse est null", async () => {
    read.findCatalogPage.mockResolvedValue({
      rows: [{ decorator: saved, photoKey: null }],
      total: 1,
    })
    const { items } = await DecoratorsServicesImpl.catalogCollections()
    expect(items[0].photoUrl).toBeNull()
  })

  test("par défaut : le nom, de A à Z, sans recherche ; rend une page", async () => {
    read.findCatalogPage.mockResolvedValue({ rows: [row], total: 31 })

    const page = await DecoratorsServicesImpl.catalogCollections({
      page: "2",
      pageSize: "12",
    } as never)

    expect(read.findCatalogPage).toHaveBeenCalledWith({
      page: 2,
      pageSize: 12,
      search: "",
      orderBy: "lastName",
      orderDirection: "asc",
    })
    expect(page).toMatchObject({
      total: 31,
      page: 2,
      pageSize: 12,
      pageCount: 3,
    })
  })

  test("passe la recherche et le tri choisis à la lecture publique, jamais à celle du back-office", async () => {
    read.findCatalogPage.mockResolvedValue({ rows: [], total: 0 })

    await DecoratorsServicesImpl.catalogCollections({
      search: " perez ",
      orderBy: "createdAt",
      orderDirection: "desc",
    })

    expect(read.findCatalogPage).toHaveBeenCalledWith(
      expect.objectContaining({
        search: "perez",
        orderBy: "createdAt",
        orderDirection: "desc",
      })
    )
    // `findPage` cherche aussi dans le téléphone, l'email et l'expérience.
    expect(read.findPage).not.toHaveBeenCalled()
  })

  test("un tri hors de la liste publique est refusé, sans lire la base", async () => {
    await expect(
      DecoratorsServicesImpl.catalogCollections({ orderBy: "phone" } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      DecoratorsServicesImpl.catalogCollections({
        orderBy: "updatedAt",
      } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findCatalogPage).not.toHaveBeenCalled()
  })

  test("une page ou une taille invalide est refusée, sans lire la base", async () => {
    await expect(
      DecoratorsServicesImpl.catalogCollections({ page: "abc" } as never)
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      DecoratorsServicesImpl.catalogCollections({ pageSize: 1000 })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findCatalogPage).not.toHaveBeenCalled()
  })
})

describe("collections", () => {
  test("est publique : aucune session ni permission demandée", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 1 })

    await DecoratorsServicesImpl.collections()

    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })

  test("valide la query, passe les défauts au repository et rend une page", async () => {
    read.findPage.mockResolvedValue({ rows: [row], total: 31 })

    const page = await DecoratorsServicesImpl.collections({
      page: "2",
      pageSize: "10",
      search: "amateur",
    })

    expect(read.findPage).toHaveBeenCalledWith({
      page: 2,
      pageSize: 10,
      search: "amateur",
      orderBy: "createdAt",
      orderDirection: "desc",
    })
    expect(page).toEqual({
      items: [decorator],
      total: 31,
      page: 2,
      pageSize: 10,
      pageCount: 4,
    })
  })

  test("un décorateur sans photo (ou dont le média est supprimé) n'a ni photoId ni adresse", async () => {
    read.findPage.mockResolvedValue({
      rows: [{ decorator: saved, photoKey: null }],
      total: 1,
    })

    const { items } = await DecoratorsServicesImpl.collections()

    expect(items[0]).toMatchObject({ photoId: null, photoUrl: null })
  })

  test("une query invalide lève ValidationError sans lire la base", async () => {
    await expect(
      DecoratorsServicesImpl.collections({ orderBy: "email" as never })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findPage).not.toHaveBeenCalled()
  })
})

describe("getById", () => {
  test("rend le décorateur, textes absents vides", async () => {
    read.findById.mockResolvedValue(row)
    expect(await DecoratorsServicesImpl.getById("decorator-id")).toEqual(
      decorator
    )
  })

  test("NotFound s'il n'existe pas", async () => {
    read.findById.mockResolvedValue(null)
    await expect(DecoratorsServicesImpl.getById("nope")).rejects.toBeInstanceOf(
      NotFound
    )
  })
})

describe("create", () => {
  test("sans photo : les textes vides partent à null, puis le décorateur est relu", async () => {
    write.create.mockResolvedValue(saved)
    read.findById.mockResolvedValue(row)

    expect(
      await DecoratorsServicesImpl.create({
        firstName: "Rose",
        lastName: "Lyons",
      })
    ).toEqual(decorator)
    expect(write.create).toHaveBeenCalledWith({
      firstName: "Rose",
      lastName: "Lyons",
      phone: null,
      email: null,
      experience: null,
      averageCreationTime: null,
      decorationType: null,
      photoId: null,
    })
    expect(medias.getById).not.toHaveBeenCalled()
  })

  test("une date de création fournie (reprise de la V1) date aussi la dernière modification", async () => {
    write.create.mockResolvedValue(saved)
    read.findById.mockResolvedValue(row)

    await DecoratorsServicesImpl.create({
      firstName: "Rose",
      lastName: "Lyons",
      createdAt: "2026-10-30T22:50:48.000Z",
    })

    const date = new Date("2026-10-30T22:50:48.000Z")
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({ createdAt: date, updatedAt: date })
    )
  })

  test("sans date de création, le repository n'en reçoit pas : la base date le décorateur", async () => {
    write.create.mockResolvedValue(saved)
    read.findById.mockResolvedValue(row)

    await DecoratorsServicesImpl.create({
      firstName: "Rose",
      lastName: "Lyons",
    })

    const written = write.create.mock.calls.at(-1)?.[0]
    expect(written).not.toHaveProperty("createdAt")
    expect(written).not.toHaveProperty("updatedAt")
  })

  test("une date de création invalide ou dans le futur est refusée : aucune écriture", async () => {
    for (const createdAt of ["hier", "2999-01-01T00:00:00.000Z"]) {
      await expect(
        DecoratorsServicesImpl.create({
          firstName: "Rose",
          lastName: "Lyons",
          createdAt,
        })
      ).rejects.toBeInstanceOf(ValidationError)
    }
    expect(write.create).not.toHaveBeenCalled()
  })

  test("avec une photo : le média doit exister et être une image", async () => {
    medias.getById.mockResolvedValue(image("media-id"))
    write.create.mockResolvedValue(saved)
    read.findById.mockResolvedValue(row)

    await DecoratorsServicesImpl.create({
      firstName: "Rose",
      lastName: "De Bellombre",
      photoId: "media-id",
    })

    expect(medias.getById).toHaveBeenCalledWith("media-id")
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({ photoId: "media-id" })
    )
  })

  test("refuse un fichier qui n'est pas une image (BadRequest), sans rien créer", async () => {
    medias.getById.mockResolvedValue(image("media-id", "application/pdf"))

    await expect(
      DecoratorsServicesImpl.create({
        firstName: "Rose",
        lastName: "De Bellombre",
        photoId: "media-id",
      })
    ).rejects.toBeInstanceOf(BadRequest)
    expect(write.create).not.toHaveBeenCalled()
  })

  test("une fiche invalide lève ValidationError sans rien créer", async () => {
    await expect(
      DecoratorsServicesImpl.create({ firstName: "", lastName: "Lyons" })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(write.create).not.toHaveBeenCalled()
  })
})

describe("update", () => {
  test("n'envoie que les champs reçus ; un texte vidé part à null", async () => {
    write.update.mockResolvedValue(saved)
    read.findById.mockResolvedValue(row)

    await DecoratorsServicesImpl.update("decorator-id", {
      email: "",
      experience: "Expert",
      decorationType: "",
    })

    expect(write.update).toHaveBeenCalledWith("decorator-id", {
      email: null,
      experience: "Expert",
      decorationType: null,
    })
  })

  test("NotFound si le décorateur n'existe pas (ou plus)", async () => {
    write.update.mockResolvedValue(null)
    await expect(
      DecoratorsServicesImpl.update("nope", { experience: "expert" })
    ).rejects.toBeInstanceOf(NotFound)
  })
})

describe("updatePhoto", () => {
  test("pose la nouvelle photo, puis retire l'ancienne du stockage", async () => {
    read.findById.mockResolvedValue(row)
    medias.getById.mockImplementation(async (id) => image(id))
    write.setPhoto.mockResolvedValue(true)

    await DecoratorsServicesImpl.updatePhoto("decorator-id", {
      photoId: "new-media",
    })

    expect(write.setPhoto).toHaveBeenCalledWith("decorator-id", "new-media")
    expect(medias.deleteWithFileByKey).toHaveBeenCalledWith(
      "photos/decorators/media-id.webp"
    )
  })

  test("retirer la photo (null) supprime l'ancienne sans demander de nouveau média", async () => {
    read.findById.mockResolvedValue(row)
    medias.getById.mockResolvedValue(image("media-id"))
    write.setPhoto.mockResolvedValue(true)

    await DecoratorsServicesImpl.updatePhoto("decorator-id", { photoId: null })

    expect(write.setPhoto).toHaveBeenCalledWith("decorator-id", null)
    expect(medias.getById).toHaveBeenCalledOnce()
    expect(medias.deleteWithFileByKey).toHaveBeenCalledOnce()
  })

  test("la même photo : rien n'est écrit ni supprimé", async () => {
    read.findById.mockResolvedValue(row)

    expect(
      await DecoratorsServicesImpl.updatePhoto("decorator-id", {
        photoId: "media-id",
      })
    ).toEqual(decorator)
    expect(write.setPhoto).not.toHaveBeenCalled()
    expect(medias.deleteWithFileByKey).not.toHaveBeenCalled()
  })

  test("un échec du nettoyage de l'ancienne photo ne fait pas échouer la mise à jour", async () => {
    read.findById.mockResolvedValue(row)
    medias.getById.mockImplementation(async (id) => image(id))
    write.setPhoto.mockResolvedValue(true)
    medias.deleteWithFileByKey.mockRejectedValue(new Error("S3 injoignable"))

    await expect(
      DecoratorsServicesImpl.updatePhoto("decorator-id", {
        photoId: "new-media",
      })
    ).resolves.toBeDefined()
  })

  test("refuse un fichier qui n'est pas une image, sans toucher à la photo", async () => {
    read.findById.mockResolvedValue(row)
    medias.getById.mockResolvedValue(image("new-media", "video/mp4"))

    await expect(
      DecoratorsServicesImpl.updatePhoto("decorator-id", {
        photoId: "new-media",
      })
    ).rejects.toBeInstanceOf(BadRequest)
    expect(write.setPhoto).not.toHaveBeenCalled()
  })

  test("NotFound si le décorateur n'existe pas", async () => {
    read.findById.mockResolvedValue(null)
    await expect(
      DecoratorsServicesImpl.updatePhoto("nope", { photoId: null })
    ).rejects.toBeInstanceOf(NotFound)
  })
})

describe("delete", () => {
  test("suppression douce", async () => {
    write.delete.mockResolvedValue(true)
    await DecoratorsServicesImpl.delete("decorator-id")
    expect(write.delete).toHaveBeenCalledWith("decorator-id")
  })

  test("NotFound s'il n'existe pas (ou plus)", async () => {
    write.delete.mockResolvedValue(false)
    await expect(DecoratorsServicesImpl.delete("nope")).rejects.toBeInstanceOf(
      NotFound
    )
  })
})

describe("deleteMany", () => {
  test("rend compte décorateur par décorateur, dans l'ordre de la demande", async () => {
    write.deleteMany.mockResolvedValue(["c", "a"])

    expect(
      await DecoratorsServicesImpl.deleteMany({ ids: ["a", "b", "c", "a"] })
    ).toEqual({
      success: ["a", "c"],
      fail: [{ id: "b", reason: "Décorateur introuvable." }],
    })
    expect(write.deleteMany).toHaveBeenCalledWith(["a", "b", "c"])
  })
})

describe("isPublicPhoto", () => {
  test("est publique et demande au repository si le média est la photo d'un décorateur", async () => {
    read.isPhoto.mockResolvedValue(true)
    expect(await DecoratorsServicesImpl.isPublicPhoto("media-id")).toBe(true)
    expect(read.isPhoto).toHaveBeenCalledWith("media-id")
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })

  test("un id vide n'est la photo de personne", async () => {
    expect(await DecoratorsServicesImpl.isPublicPhoto(" ")).toBe(false)
    expect(read.isPhoto).not.toHaveBeenCalled()
  })
})
