// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest"

import { NotFound } from "@/core/http/http-errors"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { ClientsServicesImpl } from "@/features/clients/services"
import { MediasServicesImpl } from "@/features/medias/services"
import { StorageServicesImpl } from "@/features/storage/services"
import { ForbiddenError, ValidationError } from "@/lib/errors"

import { ClientDocumentsReadRepositoriesImpl } from "../repositories/read"
import { ClientDocumentsWriteRepositoriesImpl } from "../repositories/write"
import { ClientDocumentsServicesImpl } from "../services"

vi.mock("@/features/accounts/services", () => ({
  AccountsServicesImpl: { requirePermission: vi.fn() },
}))
vi.mock("@/features/clients/services", () => ({
  ClientsServicesImpl: { getById: vi.fn() },
}))
vi.mock("@/features/medias/services", () => ({
  MediasServicesImpl: {
    create: vi.fn(),
    deleteByKey: vi.fn(),
    deleteWithFileByKey: vi.fn(),
  },
}))
vi.mock("@/features/storage/services", () => ({
  StorageServicesImpl: { put: vi.fn(), remove: vi.fn() },
}))
vi.mock("../repositories/read", () => ({
  ClientDocumentsReadRepositoriesImpl: { findPage: vi.fn(), findById: vi.fn() },
}))
vi.mock("../repositories/write", () => ({
  ClientDocumentsWriteRepositoriesImpl: { create: vi.fn(), delete: vi.fn() },
}))

const accounts = vi.mocked(AccountsServicesImpl)
const clients = vi.mocked(ClientsServicesImpl)
const medias = vi.mocked(MediasServicesImpl)
const storage = vi.mocked(StorageServicesImpl)
const read = vi.mocked(ClientDocumentsReadRepositoriesImpl)
const write = vi.mocked(ClientDocumentsWriteRepositoriesImpl)

const media = {
  id: "media-id",
  originalName: "mandat_4598.pdf",
  size: 245,
  mimetype: "application/pdf",
  extension: "pdf",
  key: "documents/clients/abc.pdf",
  createdAt: new Date("2026-09-19T02:18:00Z"),
  updatedAt: new Date("2026-09-19T02:18:00Z"),
  deletedAt: null,
}
const document = {
  id: "doc-id",
  clientId: "client-id",
  mediaId: "media-id",
  title: "Mandat",
  description: null,
  createdAt: new Date("2026-09-19T02:18:00Z"),
  updatedAt: new Date("2026-09-19T02:18:00Z"),
  deletedAt: null,
}

const pdf = (name = "mandat_4598.pdf", size = 245) =>
  new File([new Uint8Array(size)], name, { type: "application/pdf" })

beforeEach(() => {
  vi.resetAllMocks()
})

describe("collections", () => {
  test("exige client:read et rend la page, document et fichier fusionnés", async () => {
    read.findPage.mockResolvedValue({ rows: [{ document, media }], total: 6 })

    const page = await ClientDocumentsServicesImpl.collections("client-id", {
      pageSize: 5,
    })

    expect(accounts.requirePermission).toHaveBeenCalledWith("client:read")
    expect(read.findPage).toHaveBeenCalledWith(
      "client-id",
      expect.objectContaining({ page: 1, pageSize: 5, search: "" })
    )
    expect(page).toEqual({
      items: [
        {
          id: "doc-id",
          clientId: "client-id",
          title: "Mandat",
          description: null,
          originalName: "mandat_4598.pdf",
          mimetype: "application/pdf",
          extension: "pdf",
          size: 245,
          key: "documents/clients/abc.pdf",
          createdAt: document.createdAt,
        },
      ],
      total: 6,
      page: 1,
      pageSize: 5,
      pageCount: 2,
    })
  })

  test("sans la permission, rien n'est lu", async () => {
    accounts.requirePermission.mockRejectedValue(
      new ForbiddenError("Accès refusé.")
    )
    await expect(
      ClientDocumentsServicesImpl.collections("client-id")
    ).rejects.toBeInstanceOf(ForbiddenError)
    expect(read.findPage).not.toHaveBeenCalled()
  })

  test("une query invalide lève ValidationError", async () => {
    await expect(
      ClientDocumentsServicesImpl.collections("client-id", { page: "abc" })
    ).rejects.toBeInstanceOf(ValidationError)
  })
})

describe("create", () => {
  beforeEach(() => {
    clients.getById.mockResolvedValue({ id: "client-id" } as never)
    storage.put.mockResolvedValue({} as never)
    medias.create.mockResolvedValue(media)
    write.create.mockResolvedValue(document)
  })

  test("exige client:update-documents, écrit sur S3 sous documents/clients/, puis le média, puis le document", async () => {
    const result = await ClientDocumentsServicesImpl.create("client-id", {
      file: pdf(),
      title: "Mandat",
      description: "Signé",
    })

    expect(accounts.requirePermission).toHaveBeenCalledWith(
      "client:update-documents"
    )
    const [{ key, contentType }] = storage.put.mock.calls[0]
    expect(key).toMatch(/^documents\/clients\/[0-9a-f-]{36}\.pdf$/)
    expect(contentType).toBe("application/pdf")
    expect(medias.create).toHaveBeenCalledWith({
      originalName: "mandat_4598.pdf",
      size: 245,
      mimetype: "application/pdf",
      extension: "pdf",
      key,
    })
    expect(write.create).toHaveBeenCalledWith({
      clientId: "client-id",
      mediaId: "media-id",
      title: "Mandat",
      description: "Signé",
    })
    expect(result.title).toBe("Mandat")
  })

  test("titre vide : le nom du fichier sans extension ; description vide : null", async () => {
    await ClientDocumentsServicesImpl.create("client-id", { file: pdf() })
    expect(write.create).toHaveBeenCalledWith(
      expect.objectContaining({ title: "mandat_4598", description: null })
    )
  })

  test("l'extension vient du type, jamais du nom envoyé", async () => {
    await ClientDocumentsServicesImpl.create("client-id", {
      file: new File([new Uint8Array(5)], "../evil.php", {
        type: "image/png",
      }),
    })
    expect(storage.put.mock.calls[0][0].key).toMatch(/\.png$/)
    expect(medias.create).toHaveBeenCalledWith(
      expect.objectContaining({ originalName: "evil.php", extension: "png" })
    )
  })

  test("un fichier refusé n'est jamais envoyé", async () => {
    await expect(
      ClientDocumentsServicesImpl.create("client-id", {
        file: new File([new Uint8Array(5)], "a.xlsx", {
          type: "application/vnd.ms-excel",
        }),
      })
    ).rejects.toBeInstanceOf(ValidationError)
    expect(storage.put).not.toHaveBeenCalled()
  })

  test("un client inconnu : NotFound, rien n'est envoyé", async () => {
    clients.getById.mockRejectedValue(new NotFound("Client introuvable."))
    await expect(
      ClientDocumentsServicesImpl.create("nope", { file: pdf() })
    ).rejects.toBeInstanceOf(NotFound)
    expect(storage.put).not.toHaveBeenCalled()
  })

  test("si le document n'est pas créé, le fichier est retiré du stockage et la ligne medias aussi", async () => {
    write.create.mockRejectedValue(new Error("base en panne"))
    storage.remove.mockResolvedValue()
    medias.deleteByKey.mockResolvedValue()

    await expect(
      ClientDocumentsServicesImpl.create("client-id", { file: pdf() })
    ).rejects.toThrow("base en panne")

    const { key } = storage.put.mock.calls[0][0]
    expect(storage.remove).toHaveBeenCalledWith(key)
    expect(medias.deleteByKey).toHaveBeenCalledWith(key)
  })

  test("un nettoyage qui échoue ne remplace pas l'erreur d'origine", async () => {
    write.create.mockRejectedValue(new Error("base en panne"))
    storage.remove.mockRejectedValue(new Error("S3 en panne"))
    medias.deleteByKey.mockRejectedValue(new NotFound("Fichier introuvable."))

    await expect(
      ClientDocumentsServicesImpl.create("client-id", { file: pdf() })
    ).rejects.toThrow("base en panne")
  })
})

describe("delete", () => {
  test("retire le fichier puis supprime le document", async () => {
    read.findById.mockResolvedValue({ document, media })
    medias.deleteWithFileByKey.mockResolvedValue()
    write.delete.mockResolvedValue(true)

    await ClientDocumentsServicesImpl.delete("client-id", "doc-id")

    expect(accounts.requirePermission).toHaveBeenCalledWith(
      "client:update-documents"
    )
    expect(read.findById).toHaveBeenCalledWith("client-id", "doc-id")
    expect(medias.deleteWithFileByKey).toHaveBeenCalledWith(media.key)
    expect(write.delete).toHaveBeenCalledWith("client-id", "doc-id")
  })

  test("un document inconnu ou d'un autre client : NotFound, rien n'est retiré", async () => {
    read.findById.mockResolvedValue(null)
    await expect(
      ClientDocumentsServicesImpl.delete("client-id", "doc-id")
    ).rejects.toBeInstanceOf(NotFound)
    expect(medias.deleteWithFileByKey).not.toHaveBeenCalled()
  })

  test("fichier déjà absent du stockage : la ligne medias est nettoyée et le document supprimé", async () => {
    read.findById.mockResolvedValue({ document, media })
    medias.deleteWithFileByKey.mockRejectedValue(new NotFound("absent"))
    medias.deleteByKey.mockResolvedValue()
    write.delete.mockResolvedValue(true)

    await ClientDocumentsServicesImpl.delete("client-id", "doc-id")

    expect(medias.deleteByKey).toHaveBeenCalledWith(media.key)
    expect(write.delete).toHaveBeenCalled()
  })

  test("stockage injoignable : l'erreur remonte et le document reste", async () => {
    read.findById.mockResolvedValue({ document, media })
    medias.deleteWithFileByKey.mockRejectedValue(new Error("S3 en panne"))

    await expect(
      ClientDocumentsServicesImpl.delete("client-id", "doc-id")
    ).rejects.toThrow("S3 en panne")
    expect(write.delete).not.toHaveBeenCalled()
  })
})
