// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import {
  BadGateway,
  BadRequest,
  Conflict,
  NotFound,
} from "@/core/http/http-errors"
import type { DecoratorsSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { AuditServicesImpl } from "@/features/audit/services"
import { MediasServicesImpl } from "@/features/medias/services"
import { StorageServicesImpl } from "@/features/storage/services"
import { ForbiddenError, ValidationError } from "@/lib/errors"
import { toMediaUrl } from "@/lib/media-url"

import type { DecoratorRow, DecoratorWorkRow } from "../entities/repository"
import { DecoratorsReadRepositoriesImpl } from "../repositories/read"
import { DecoratorsWriteRepositoriesImpl } from "../repositories/write"
import { DecoratorsServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn() },
}))
vi.mock("@/features/audit/services", async () => {
  const diff = await vi.importActual<
    typeof import("@/features/audit/entities/audit-diff")
  >("@/features/audit/entities/audit-diff")
  return {
    AuditServicesImpl: {
      record: vi.fn(),
      recordMany: vi.fn(),
      changes: diff.auditChanges,
      values: diff.auditValues,
    },
  }
})
vi.mock("@/features/medias/services", () => ({
  MediasServicesImpl: {
    getById: vi.fn(),
    deleteWithFileByKey: vi.fn(),
    deleteManyByKeys: vi.fn(),
  },
}))
vi.mock("@/features/storage/services", () => ({
  StorageServicesImpl: { removeMany: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  DecoratorsReadRepositoriesImpl: {
    findById: vi.fn(),
    findByIds: vi.fn(),
    findPage: vi.fn(),
    findCatalogPage: vi.fn(),
    findLatest: vi.fn(),
    isPhoto: vi.fn(),
    isWork: vi.fn(),
    findWorks: vi.fn(),
    findUsedWorkMediaIds: vi.fn(),
  },
}))
vi.mock("../repositories/write", () => ({
  DecoratorsWriteRepositoriesImpl: {
    create: vi.fn(),
    update: vi.fn(),
    setPhoto: vi.fn(),
    setWorks: vi.fn(),
    deleteWorks: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const audit = vi.mocked(AuditServicesImpl)
const medias = vi.mocked(MediasServicesImpl)
const storage = vi.mocked(StorageServicesImpl)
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
  worksCount: 0,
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
  worksCount: 0,
  createdAt: saved.createdAt,
  updatedAt: saved.updatedAt,
}

const image = (id: string, mimetype = "image/webp") =>
  ({
    id,
    key: `photos/decorators/${id}.webp`,
    originalName: `${id}.webp`,
    mimetype,
  }) as never

beforeEach(() => {
  vi.resetAllMocks()
  accounts.requirePermission.mockResolvedValue({} as never)
  // Sans réalisation, sauf mention contraire.
  read.findWorks.mockResolvedValue([])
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
    "listWorks",
    "decorator:read",
    () => DecoratorsServicesImpl.listWorks("decorator-id"),
  ],
  [
    "replaceWorks",
    "decorator:update-works",
    () => DecoratorsServicesImpl.replaceWorks("decorator-id", { mediaIds: [] }),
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
    expect(storage.removeMany).not.toHaveBeenCalled()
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
      {
        decorator: { ...saved, decorationType: null },
        photoKey: null,
        worksCount: 0,
      },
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
      works: [],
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
      "works",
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
      worksCount: 0,
    })

    expect(await DecoratorsServicesImpl.catalogDetail(ID)).toMatchObject({
      phone: "",
      email: "",
      experience: "",
      averageCreationTime: "",
      photoUrl: null,
    })
  })

  test("rend ses réalisations dans l'ordre : un id et une adresse, jamais le nom du fichier ni un média supprimé", async () => {
    read.findById.mockResolvedValue(row)
    read.findWorks.mockResolvedValue([
      work("a", 1),
      work("supprimée", 2, true),
      work("b", 3),
    ])

    const { works } = await DecoratorsServicesImpl.catalogDetail(ID)

    expect(read.findWorks).toHaveBeenCalledWith(["decorator-id"])
    expect(works).toEqual([
      { id: "a", url: toMediaUrl(workKey("a")) },
      { id: "b", url: toMediaUrl(workKey("b")) },
    ])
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
      rows: [{ decorator: saved, photoKey: null, worksCount: 0 }],
      total: 1,
    })
    const { items } = await DecoratorsServicesImpl.catalogCollections()
    expect(items[0].photoUrl).toBeNull()
  })

  test("par défaut : les plus récents, sans recherche ; rend une page", async () => {
    read.findCatalogPage.mockResolvedValue({ rows: [row], total: 31 })

    const page = await DecoratorsServicesImpl.catalogCollections({
      page: "2",
      pageSize: "12",
    } as never)

    expect(read.findCatalogPage).toHaveBeenCalledWith({
      page: 2,
      pageSize: 12,
      search: "",
      orderBy: "createdAt",
      orderDirection: "desc",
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
      rows: [{ decorator: saved, photoKey: null, worksCount: 0 }],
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
    write.create.mockResolvedValue({ ...saved, photoId: null })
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
    // Une lecture du média pour le journal (le nom de l'ancienne photo), une pour le nettoyage de son fichier.
    expect(medias.getById).toHaveBeenCalledTimes(2)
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

describe("isPublicWork", () => {
  test("est publique et demande au repository si le média est une réalisation", async () => {
    read.isWork.mockResolvedValue(true)
    expect(await DecoratorsServicesImpl.isPublicWork("media-id")).toBe(true)
    expect(read.isWork).toHaveBeenCalledWith("media-id")
    expect(accounts.requirePermission).not.toHaveBeenCalled()
  })

  test("un id vide n'est la réalisation de personne", async () => {
    expect(await DecoratorsServicesImpl.isPublicWork(" ")).toBe(false)
    expect(read.isWork).not.toHaveBeenCalled()
  })
})

describe("journal d'audit", () => {
  const other: DecoratorRow = {
    decorator: {
      ...saved,
      id: "b",
      firstName: "Lara",
      lastName: "Vance",
      phone: null,
      email: null,
      experience: null,
      averageCreationTime: null,
      photoId: null,
    },
    photoKey: null,
    worksCount: 0,
  }

  beforeEach(() => {
    accounts.requirePermission.mockResolvedValue({
      employeeId: "emp-1",
    } as never)
    medias.getById.mockImplementation(async (id) => image(id))
    read.findByIds.mockResolvedValue([])
  })

  test("création : la saisie, la photo en liste d'un fichier, le téléphone cherchable", async () => {
    write.create.mockResolvedValue(saved)
    read.findById.mockResolvedValue(row)
    await DecoratorsServicesImpl.create({
      firstName: "Rose",
      lastName: "De Bellombre",
      phone: "555-2901",
      email: "rosedebellombr@mail.fb",
      experience: "Amateur",
      averageCreationTime: "Quelques heures / Jours",
      photoId: "media-id",
    })
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "emp-1",
      action: "decorator.created",
      targetId: "decorator-id",
      targetLabel: "Rose De Bellombre",
      searchTerms: ["555-2901"],
      data: {
        input: {
          firstName: "Rose",
          lastName: "De Bellombre",
          phone: "555-2901",
          email: "rosedebellombr@mail.fb",
          experience: "Amateur",
          averageCreationTime: "Quelques heures / Jours",
          photoId: [{ id: "media-id", name: "media-id.webp" }],
        },
      },
    })
  })

  describe("création reprise de la V1 (date de création imposée)", () => {
    const imposed = "2026-10-30T22:50:48.000Z"
    const create = () =>
      DecoratorsServicesImpl.create({
        firstName: "Rose",
        lastName: "De Bellombre",
        createdAt: imposed,
      })

    beforeEach(() => {
      write.create.mockResolvedValue(saved)
      read.findById.mockResolvedValue(row)
    })

    test("le rôle système : la ligne du journal est datée de la création du décorateur, la session en est l'auteur", async () => {
      accounts.requirePermission.mockResolvedValue({
        employeeId: "emp-1",
        role: { kind: "system" },
      } as never)

      await create()

      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({
          authorId: "emp-1",
          action: "decorator.created",
          createdAt: new Date(imposed),
        })
      )
    })

    test.each([
      ["un rôle personnalisé", { kind: "custom" }],
      ["un rôle par défaut", { kind: "default" }],
      ["aucun rôle", null],
    ])(
      "%s ne peut pas antidater le journal : la ligne est datée à l'écriture",
      async (_label, role) => {
        accounts.requirePermission.mockResolvedValue({
          employeeId: "emp-1",
          role,
        } as never)

        await create()

        expect(audit.record).toHaveBeenCalledTimes(1)
        expect(audit.record.mock.calls[0][0]).not.toHaveProperty("createdAt")
        // Le décorateur, lui, garde la date imposée : seul le journal est protégé.
        expect(write.create).toHaveBeenCalledWith(
          expect.objectContaining({ createdAt: new Date(imposed) })
        )
      }
    )

    test("le rôle système sans date imposée : la ligne n'est pas datée", async () => {
      accounts.requirePermission.mockResolvedValue({
        employeeId: "emp-1",
        role: { kind: "system" },
      } as never)

      await DecoratorsServicesImpl.create({
        firstName: "Rose",
        lastName: "De Bellombre",
      })

      expect(audit.record.mock.calls[0][0]).not.toHaveProperty("createdAt")
    })
  })

  test("modification : l'ancienne et la nouvelle valeur ; la photo n'est pas relue", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue({
      ...saved,
      lastName: "Vance",
      experience: "Confirmé",
    })
    await DecoratorsServicesImpl.update("decorator-id", {
      lastName: "Vance",
      experience: "Confirmé",
    })
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "emp-1",
      action: "decorator.updated",
      targetId: "decorator-id",
      targetLabel: "Rose Vance",
      // Le téléphone, et l'ancien nom (« Prénom Nom ») d'un décorateur renommé.
      searchTerms: ["555-2901", "Rose De Bellombre"],
      data: {
        changes: [
          { field: "lastName", from: "De Bellombre", to: "Vance" },
          { field: "experience", from: "Amateur", to: "Confirmé" },
        ],
      },
    })
    expect(medias.getById).not.toHaveBeenCalled()
  })

  test("un champ facultatif effacé : ancienne valeur, puis `null`", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue({ ...saved, email: null })
    await DecoratorsServicesImpl.update("decorator-id", { email: "" })
    expect(audit.record.mock.calls[0][0].data?.changes).toEqual([
      { field: "email", from: "rosedebellombr@mail.fb", to: null },
    ])
  })

  test("aucune ligne quand rien ne change", async () => {
    read.findById.mockResolvedValue(row)
    write.update.mockResolvedValue(saved)
    await DecoratorsServicesImpl.update("decorator-id", { firstName: "Rose" })
    expect(write.update).toHaveBeenCalledTimes(1)
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("photo remplacée : l'ancienne retirée, la nouvelle ajoutée, le nom de l'ancienne lu avant son nettoyage", async () => {
    read.findById.mockResolvedValue(row)
    write.setPhoto.mockResolvedValue(true)
    medias.deleteWithFileByKey.mockImplementation(async () => {
      // Au nettoyage, le journal a déjà lu le nom de l'ancienne photo et écrit sa ligne.
      expect(audit.record).toHaveBeenCalledTimes(1)
    })
    await DecoratorsServicesImpl.updatePhoto("decorator-id", {
      photoId: "new-media",
    })
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "emp-1",
      action: "decorator.updated",
      targetId: "decorator-id",
      targetLabel: "Rose De Bellombre",
      searchTerms: ["555-2901"],
      data: {
        changes: [
          {
            field: "photoId",
            added: [{ id: "new-media", name: "new-media.webp" }],
            removed: [{ id: "media-id", name: "media-id.webp" }],
          },
        ],
      },
    })
    expect(medias.deleteWithFileByKey).toHaveBeenCalledTimes(1)
  })

  test("photo retirée : seulement un élément retiré", async () => {
    read.findById.mockResolvedValue(row)
    write.setPhoto.mockResolvedValue(true)
    await DecoratorsServicesImpl.updatePhoto("decorator-id", { photoId: null })
    expect(audit.record.mock.calls[0][0].data?.changes).toEqual([
      {
        field: "photoId",
        added: [],
        removed: [{ id: "media-id", name: "media-id.webp" }],
      },
    ])
  })

  test("photo posée sur un décorateur qui n'en avait pas : seulement un élément ajouté", async () => {
    read.findById.mockResolvedValue(other)
    write.setPhoto.mockResolvedValue(true)
    await DecoratorsServicesImpl.updatePhoto("b", { photoId: "new-media" })
    expect(audit.record.mock.calls[0][0].data?.changes).toEqual([
      {
        field: "photoId",
        added: [{ id: "new-media", name: "new-media.webp" }],
        removed: [],
      },
    ])
  })

  test("la même photo : rien n'est écrit", async () => {
    read.findById.mockResolvedValue(row)
    await DecoratorsServicesImpl.updatePhoto("decorator-id", {
      photoId: "media-id",
    })
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("un média introuvable : l'identifiant tient lieu de nom", async () => {
    read.findById.mockResolvedValue(other)
    write.setPhoto.mockResolvedValue(true)
    medias.getById.mockImplementation(async (id) => {
      if (id === "new-media") return image(id)
      throw new NotFound("Fichier introuvable.")
    })
    await DecoratorsServicesImpl.updatePhoto("b", { photoId: "new-media" })
    expect(audit.record).toHaveBeenCalledTimes(1)
  })

  test("suppression : l'instantané (photo comprise), relu avant d'être supprimé", async () => {
    read.findByIds.mockResolvedValue([row])
    write.delete.mockImplementation(async () => {
      expect(read.findByIds).toHaveBeenCalledWith(["decorator-id"])
      return true
    })
    await DecoratorsServicesImpl.delete("decorator-id")
    expect(audit.record).toHaveBeenCalledWith({
      authorId: "emp-1",
      action: "decorator.deleted",
      targetId: "decorator-id",
      targetLabel: "Rose De Bellombre",
      searchTerms: ["555-2901"],
      data: {
        snapshot: {
          firstName: "Rose",
          lastName: "De Bellombre",
          phone: "555-2901",
          email: "rosedebellombr@mail.fb",
          experience: "Amateur",
          averageCreationTime: "Quelques heures / Jours",
          photoId: [{ id: "media-id", name: "media-id.webp" }],
        },
      },
    })
  })

  test("suppression multiple : une ligne par décorateur réellement supprimé, en un lot, dans l'ordre de la demande", async () => {
    read.findByIds.mockResolvedValue([other, row])
    write.deleteMany.mockResolvedValue(["b", "decorator-id"])
    await DecoratorsServicesImpl.deleteMany({
      ids: ["decorator-id", "ghost", "b"],
    })
    expect(audit.record).not.toHaveBeenCalled()
    const [events] = vi.mocked(audit.recordMany).mock.calls[0]
    expect(events.map((event) => event.targetId)).toEqual(["decorator-id", "b"])
    expect(events.every((event) => event.action === "decorator.deleted")).toBe(
      true
    )
    expect(events.every((event) => event.authorId === "emp-1")).toBe(true)
  })

  test("un compte sans fiche employé : l'auteur est `null`", async () => {
    accounts.requirePermission.mockResolvedValue({ employeeId: null } as never)
    write.delete.mockResolvedValue(true)
    read.findByIds.mockResolvedValue([row])
    await DecoratorsServicesImpl.delete("decorator-id")
    expect(audit.record.mock.calls[0][0].authorId).toBeNull()
  })

  test("rien n'est écrit quand l'action est refusée (introuvable)", async () => {
    write.delete.mockResolvedValue(false)
    await expect(
      DecoratorsServicesImpl.delete("decorator-id")
    ).rejects.toBeInstanceOf(NotFound)
    write.update.mockResolvedValue(null)
    await expect(
      DecoratorsServicesImpl.update("decorator-id", { firstName: "X" })
    ).rejects.toBeInstanceOf(NotFound)
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("une panne de lecture de l'avant ne fait pas échouer la suppression : la ligne manque", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    read.findByIds.mockRejectedValue(new Error("boom"))
    write.delete.mockResolvedValue(true)
    await expect(
      DecoratorsServicesImpl.delete("decorator-id")
    ).resolves.toBeUndefined()
    expect(audit.record).not.toHaveBeenCalled()
    expect(error).toHaveBeenCalled()
    error.mockRestore()
  })
})

// ---- Réalisations

const workKey = (id: string) => `photos/decorators/works/${id}.jpg`

const work = (
  mediaId: string,
  position: number,
  deleted = false
): DecoratorWorkRow => ({
  decoratorId: "decorator-id",
  mediaId,
  key: workKey(mediaId),
  name: `${mediaId}.jpg`,
  position,
  deleted,
})

const workMedia = (id: string, override: Record<string, unknown> = {}) =>
  ({
    id,
    key: workKey(id),
    originalName: `${id}.jpg`,
    mimetype: "image/jpeg",
    size: 100_000,
    ...override,
  }) as never

// Les réalisations avant l'écriture, puis telles que la base les rend après.
function givenWorks(before: DecoratorWorkRow[], after = before) {
  read.findWorks.mockResolvedValueOnce(before).mockResolvedValueOnce(after)
}

describe("listWorks", () => {
  test("rend les images dans l'ordre, aux rangs 1..n, sans celles dont le média est supprimé", async () => {
    read.findById.mockResolvedValue(row)
    read.findWorks.mockResolvedValue([
      work("a", 1),
      work("gone", 2, true),
      work("b", 3),
    ])

    expect(await DecoratorsServicesImpl.listWorks("decorator-id")).toEqual([
      { id: "a", name: "a.jpg", position: 1, url: toMediaUrl(workKey("a")) },
      { id: "b", name: "b.jpg", position: 2, url: toMediaUrl(workKey("b")) },
    ])
    expect(read.findWorks).toHaveBeenCalledWith(["decorator-id"])
  })

  test("NotFound pour un décorateur inconnu ou supprimé, sans lire ses réalisations", async () => {
    read.findById.mockResolvedValue(null)
    await expect(
      DecoratorsServicesImpl.listWorks("nope")
    ).rejects.toBeInstanceOf(NotFound)
    expect(read.findWorks).not.toHaveBeenCalled()
  })
})

describe("replaceWorks", () => {
  const replace = (mediaIds: string[]) =>
    DecoratorsServicesImpl.replaceWorks("decorator-id", { mediaIds })

  const expectNothingDone = () => {
    expect(storage.removeMany).not.toHaveBeenCalled()
    expect(write.deleteWorks).not.toHaveBeenCalled()
    expect(write.setWorks).not.toHaveBeenCalled()
    expect(audit.record).not.toHaveBeenCalled()
  }

  beforeEach(() => {
    accounts.requirePermission.mockResolvedValue({
      employeeId: "emp-1",
    } as never)
    read.findById.mockResolvedValue(row)
    read.findUsedWorkMediaIds.mockResolvedValue([])
    medias.getById.mockImplementation(async (id) => workMedia(id))
    storage.removeMany.mockImplementation(async (keys) => ({
      success: keys as string[],
      fail: [],
    }))
  })

  test("ajoute des images dans l'ordre demandé et l'écrit au journal", async () => {
    givenWorks([], [work("a", 1), work("b", 2)])

    const works = await replace(["a", "b"])

    expect(works.map((item) => item.id)).toEqual(["a", "b"])
    expect(write.setWorks).toHaveBeenCalledWith("decorator-id", ["a", "b"])
    expect(storage.removeMany).not.toHaveBeenCalled()
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        authorId: "emp-1",
        action: "decorator.updated",
        targetId: "decorator-id",
        data: {
          changes: [
            {
              field: "works",
              added: [
                { id: "a", name: "a.jpg" },
                { id: "b", name: "b.jpg" },
              ],
              removed: [],
            },
          ],
        },
      })
    )
  })

  test("une image retirée : son fichier est effacé avant sa ligne, puis le reste est ordonné", async () => {
    givenWorks([work("a", 1), work("b", 2)], [work("b", 1)])

    await replace(["b"])

    expect(storage.removeMany).toHaveBeenCalledWith([workKey("a")])
    expect(write.deleteWorks).toHaveBeenCalledWith(["a"])
    expect(medias.deleteManyByKeys).toHaveBeenCalledWith({
      keys: [workKey("a")],
    })
    expect(storage.removeMany.mock.invocationCallOrder[0]).toBeLessThan(
      write.deleteWorks.mock.invocationCallOrder[0]
    )
    expect(write.setWorks).toHaveBeenCalledWith("decorator-id", ["b"])
  })

  test("une liste vide efface tout", async () => {
    givenWorks([work("a", 1), work("b", 2)], [])

    expect(await replace([])).toEqual([])
    expect(storage.removeMany).toHaveBeenCalledWith([
      workKey("a"),
      workKey("b"),
    ])
    expect(write.deleteWorks).toHaveBeenCalledWith(["a", "b"])
  })

  test("un réordonnancement n'efface rien, ne revérifie aucune image et n'écrit rien au journal", async () => {
    givenWorks([work("a", 1), work("b", 2)], [work("b", 1), work("a", 2)])

    await replace(["b", "a"])

    expect(write.setWorks).toHaveBeenCalledWith("decorator-id", ["b", "a"])
    expect(medias.getById).not.toHaveBeenCalled()
    expect(storage.removeMany).not.toHaveBeenCalled()
    expect(audit.record).not.toHaveBeenCalled()
  })

  test("un média supprimé ailleurs : son fichier est quand même effacé, sa ligne `medias` pas une seconde fois", async () => {
    givenWorks([work("gone", 1, true)], [])

    await replace([])

    expect(storage.removeMany).toHaveBeenCalledWith([workKey("gone")])
    expect(write.deleteWorks).toHaveBeenCalledWith(["gone"])
    expect(medias.deleteManyByKeys).not.toHaveBeenCalled()
  })

  test("un identifiant répété ne compte qu'une fois", async () => {
    givenWorks([])
    await replace(["a", "a"])
    expect(write.setWorks).toHaveBeenCalledWith("decorator-id", ["a"])
  })

  test.each([
    [
      "rangée ailleurs (le document d'un client)",
      { key: "documents/clients/a.jpg" },
      BadRequest,
    ],
    [
      "rangée avec les photos de profil",
      { key: "photos/decorators/a.jpg" },
      BadRequest,
    ],
    ["qui n'est pas une image", { mimetype: "application/pdf" }, BadRequest],
    ["trop lourde", { size: 2 * 1024 * 1024 + 1 }, BadRequest],
  ])(
    "refuse une image %s : rien n'est effacé ni écrit",
    async (_label, override, error) => {
      givenWorks([work("old", 1)])
      medias.getById.mockResolvedValue(workMedia("a", override))

      await expect(replace(["a"])).rejects.toBeInstanceOf(error)
      expectNothingDone()
    }
  )

  test("un média inconnu : NotFound, rien n'est effacé", async () => {
    givenWorks([work("old", 1)])
    medias.getById.mockRejectedValue(new NotFound("Fichier introuvable."))

    await expect(replace(["ghost"])).rejects.toBeInstanceOf(NotFound)
    expectNothingDone()
  })

  test("la réalisation d'un autre décorateur : Conflict, rien n'est effacé", async () => {
    givenWorks([work("old", 1)])
    read.findUsedWorkMediaIds.mockResolvedValue(["a"])

    await expect(replace(["a"])).rejects.toBeInstanceOf(Conflict)
    expectNothingDone()
  })

  test("plus de 30 images : refusé sans rien lire", async () => {
    await expect(
      replace(Array.from({ length: 31 }, (_, index) => `m${index}`))
    ).rejects.toBeInstanceOf(ValidationError)
    expect(read.findById).not.toHaveBeenCalled()
    expectNothingDone()
  })

  test("décorateur inconnu : NotFound, rien n'est effacé", async () => {
    read.findById.mockResolvedValue(null)
    await expect(replace([])).rejects.toBeInstanceOf(NotFound)
    expectNothingDone()
  })

  test("un fichier que le stockage garde : sa ligne reste, rien n'est ordonné, BadGateway, le reste est tracé", async () => {
    givenWorks([work("a", 1), work("b", 2)], [work("b", 2)])
    storage.removeMany.mockResolvedValue({
      success: [workKey("a")],
      fail: [{ id: workKey("b"), reason: "boom" }],
    })

    await expect(replace(["c"])).rejects.toBeInstanceOf(BadGateway)

    expect(write.deleteWorks).toHaveBeenCalledWith(["a"])
    expect(write.setWorks).not.toHaveBeenCalled()
    expect(audit.record.mock.calls[0][0].data?.changes).toEqual([
      { field: "works", added: [], removed: [{ id: "a", name: "a.jpg" }] },
    ])
  })

  test("une ligne `medias` qui ne se supprime pas ne fait pas échouer l'effacement", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    givenWorks([work("a", 1)], [])
    medias.deleteManyByKeys.mockRejectedValue(new Error("boom"))

    await expect(replace([])).resolves.toEqual([])
    expect(error).toHaveBeenCalled()
    error.mockRestore()
  })
})

// La suppression d'un décorateur efface d'abord ses réalisations du stockage.
describe("suppression d'un décorateur et ses réalisations", () => {
  const worksOf = (decoratorId: string, ...ids: string[]): DecoratorWorkRow[] =>
    ids.map((id, index) => ({ ...work(id, index + 1), decoratorId }))

  const rowOf = (id: string): DecoratorRow => ({
    ...row,
    decorator: { ...saved, id },
  })

  // Le stockage garde les fichiers dont la clé est donnée, et retire les autres.
  const storageKeeps = (...ids: string[]) => {
    const kept = new Set(ids.map(workKey))
    storage.removeMany.mockImplementation(async (keys) => ({
      success: (keys as string[]).filter((key) => !kept.has(key)),
      fail: (keys as string[])
        .filter((key) => kept.has(key))
        .map((id) => ({ id, reason: "boom" })),
    }))
  }

  beforeEach(() => {
    accounts.requirePermission.mockResolvedValue({
      employeeId: "emp-1",
    } as never)
    medias.getById.mockImplementation(async (id) => image(id))
    storageKeeps()
  })

  describe("delete", () => {
    beforeEach(() => {
      read.findByIds.mockResolvedValue([row])
      write.delete.mockResolvedValue(true)
    })

    test("efface les fichiers et leurs lignes avant de supprimer le décorateur", async () => {
      read.findWorks.mockResolvedValue(worksOf("decorator-id", "a", "b"))

      await DecoratorsServicesImpl.delete("decorator-id")

      expect(storage.removeMany).toHaveBeenCalledWith([
        workKey("a"),
        workKey("b"),
      ])
      expect(write.deleteWorks).toHaveBeenCalledWith(["a", "b"])
      expect(medias.deleteManyByKeys).toHaveBeenCalledWith({
        keys: [workKey("a"), workKey("b")],
      })
      expect(storage.removeMany.mock.invocationCallOrder[0]).toBeLessThan(
        write.delete.mock.invocationCallOrder[0]
      )
      expect(write.delete).toHaveBeenCalledWith("decorator-id")
    })

    test("l'instantané du journal garde le nom des réalisations", async () => {
      read.findWorks.mockResolvedValue(worksOf("decorator-id", "a"))

      await DecoratorsServicesImpl.delete("decorator-id")

      expect(audit.record.mock.calls[0][0].data?.snapshot).toMatchObject({
        works: [{ id: "a", name: "a.jpg" }],
      })
    })

    test("sans réalisation, le stockage n'est pas appelé", async () => {
      await DecoratorsServicesImpl.delete("decorator-id")
      expect(storage.removeMany).not.toHaveBeenCalled()
      expect(write.delete).toHaveBeenCalled()
    })

    test("un fichier que le stockage garde : BadGateway, le décorateur reste, ce qui est détruit est tracé", async () => {
      read.findWorks.mockResolvedValue(worksOf("decorator-id", "a", "b"))
      storageKeeps("b")

      await expect(
        DecoratorsServicesImpl.delete("decorator-id")
      ).rejects.toBeInstanceOf(BadGateway)

      expect(write.delete).not.toHaveBeenCalled()
      expect(write.deleteWorks).toHaveBeenCalledWith(["a"])
      expect(audit.record).toHaveBeenCalledTimes(1)
      expect(audit.record.mock.calls[0][0]).toMatchObject({
        action: "decorator.updated",
        data: {
          changes: [
            {
              field: "works",
              added: [],
              removed: [{ id: "a", name: "a.jpg" }],
            },
          ],
        },
      })
    })

    test("stockage injoignable : rien n'est supprimé ni écrit au journal", async () => {
      read.findWorks.mockResolvedValue(worksOf("decorator-id", "a"))
      storageKeeps("a")

      await expect(
        DecoratorsServicesImpl.delete("decorator-id")
      ).rejects.toBeInstanceOf(BadGateway)

      expect(write.delete).not.toHaveBeenCalled()
      expect(write.deleteWorks).not.toHaveBeenCalled()
      expect(medias.deleteManyByKeys).not.toHaveBeenCalled()
      expect(audit.record).not.toHaveBeenCalled()
    })

    test("la lecture des réalisations qui échoue empêche la suppression", async () => {
      read.findWorks.mockRejectedValue(new Error("boom"))
      await expect(
        DecoratorsServicesImpl.delete("decorator-id")
      ).rejects.toThrow("boom")
      expect(write.delete).not.toHaveBeenCalled()
    })
  })

  describe("deleteMany", () => {
    beforeEach(() => {
      read.findByIds.mockResolvedValue([rowOf("a"), rowOf("b"), rowOf("c")])
      write.deleteMany.mockImplementation(async (ids) => ids)
    })

    test("un seul effacement pour toute la sélection, avant la suppression", async () => {
      read.findWorks.mockResolvedValue([
        ...worksOf("a", "a1", "a2"),
        ...worksOf("b", "b1"),
      ])

      const result = await DecoratorsServicesImpl.deleteMany({
        ids: ["a", "b", "c"],
      })

      expect(result).toEqual({ success: ["a", "b", "c"], fail: [] })
      expect(read.findWorks).toHaveBeenCalledWith(["a", "b", "c"])
      expect(storage.removeMany).toHaveBeenCalledTimes(1)
      expect(storage.removeMany).toHaveBeenCalledWith(
        ["a1", "a2", "b1"].map(workKey)
      )
      expect(storage.removeMany.mock.invocationCallOrder[0]).toBeLessThan(
        write.deleteMany.mock.invocationCallOrder[0]
      )
    })

    test("un décorateur dont un fichier reste est en `fail` et gardé, les autres sont supprimés", async () => {
      read.findWorks.mockResolvedValue([
        ...worksOf("a", "a1", "a2"),
        ...worksOf("b", "b1"),
      ])
      storageKeeps("a2")

      const result = await DecoratorsServicesImpl.deleteMany({
        ids: ["a", "b", "c"],
      })

      expect(result).toEqual({
        success: ["b", "c"],
        fail: [
          {
            id: "a",
            reason: "Ses réalisations n'ont pas pu être effacées : réessayez.",
          },
        ],
      })
      expect(write.deleteMany).toHaveBeenCalledWith(["b", "c"])
      expect(write.deleteWorks).toHaveBeenCalledWith(["a1", "b1"])
      // Les supprimés en un lot ; celui qui est gardé, à part : une image de moins.
      expect(
        audit.recordMany.mock.calls[0][0].map((event) => event.targetId)
      ).toEqual(["b", "c"])
      expect(audit.record).toHaveBeenCalledTimes(1)
      expect(audit.record.mock.calls[0][0]).toMatchObject({
        action: "decorator.updated",
        targetId: "a",
        data: {
          changes: [{ removed: [{ id: "a1", name: "a1.jpg" }] }],
        },
      })
    })

    test("tous bloqués : aucune suppression demandée à la base", async () => {
      read.findWorks.mockResolvedValue(worksOf("a", "a1"))
      storageKeeps("a1")

      const result = await DecoratorsServicesImpl.deleteMany({ ids: ["a"] })

      expect(result.success).toEqual([])
      expect(write.deleteMany).not.toHaveBeenCalled()
      expect(audit.recordMany).not.toHaveBeenCalled()
      expect(audit.record).not.toHaveBeenCalled()
    })

    test("plus de 100 fichiers : les lignes `medias` partent par lots de 100", async () => {
      const ids = Array.from({ length: 250 }, (_, index) => `m${index}`)
      read.findWorks.mockResolvedValue(worksOf("a", ...ids))

      await DecoratorsServicesImpl.deleteMany({ ids: ["a"] })

      expect(
        medias.deleteManyByKeys.mock.calls.map(([dto]) => dto.keys.length)
      ).toEqual([100, 100, 50])
    })
  })
})
