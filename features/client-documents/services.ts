import type { z } from "zod"

import { NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import { S3_STORAGE_PREFIXES } from "@/core/storage"
import type { ClientDocumentsSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { ClientsServicesImpl } from "@/features/clients/services"
import type { Media } from "@/features/medias/dto/schema"
import { MediasServicesImpl } from "@/features/medias/services"
import { StorageServicesImpl } from "@/features/storage/services"
import { ValidationError } from "@/lib/errors"

import {
  CLIENT_DOCUMENT_MIME_TYPES,
  CLIENT_DOCUMENT_NAME_MAX_LENGTH,
  CLIENT_DOCUMENT_TITLE_MAX_LENGTH,
  type ClientDocument,
  type ClientDocumentMimeType,
} from "./dto/schema"
import { clientDocumentsValidator } from "./dto/validator"
import type { ClientDocumentsServices } from "./entities/services"
import { ClientDocumentsReadRepositoriesImpl } from "./repositories/read"
import { ClientDocumentsWriteRepositoriesImpl } from "./repositories/write"

const DOCUMENT_NOT_FOUND = "Document introuvable."
const DEFAULT_TITLE = "Document"

// Les fichiers des clients vivent sous `documents/clients/`. La clé porte un UUID tiré par le serveur, pas
// l'heure : `GET /api/v1/media` sert tout fichier à qui a un compte, une clé qui ne se devine pas protège les
// documents d'un client de celui qui n'a pas le droit de les lire.
const KEY_PREFIX = `${S3_STORAGE_PREFIXES.documents}/clients`

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

// Un champ facultatif laissé vide n'est pas gardé : null en base.
const nullIfBlank = (value: string) => (value === "" ? null : value)

function clientDocumentFactory(
  document: ClientDocumentsSqlInfer,
  media: Pick<Media, "originalName" | "mimetype" | "extension" | "size" | "key">
): ClientDocument {
  return {
    id: document.id,
    clientId: document.clientId,
    title: document.title,
    description: document.description,
    originalName: media.originalName,
    mimetype: media.mimetype,
    extension: media.extension,
    size: media.size,
    key: media.key,
    createdAt: document.createdAt,
  }
}

// Le nom d'origine tel qu'on le garde : sans dossier (`C:\fakepath\a.pdf` → `a.pdf`), sans espace au bord, borné.
// Il n'entre jamais dans une clé de stockage.
function originalNameFactory(file: File, extension: string) {
  const name = file.name.split(/[\\/]/).pop()?.trim() ?? ""
  return (name || `document.${extension}`).slice(
    0,
    CLIENT_DOCUMENT_NAME_MAX_LENGTH
  )
}

// Un titre laissé vide prend le nom du fichier sans son extension (« mandat_4598.pdf » → « mandat_4598 »).
function titleFactory(title: string, originalName: string) {
  if (title) return title
  const base = originalName.replace(/\.[^.]+$/, "").trim()
  return (base || DEFAULT_TITLE).slice(0, CLIENT_DOCUMENT_TITLE_MAX_LENGTH)
}

// Retire un fichier envoyé dont l'enregistrement a échoué : l'objet S3, puis sa ligne `medias` s'il en a une. Le
// nettoyage ne masque jamais l'erreur d'origine, que l'appelant relance : un échec ici ne la remplace pas.
async function discardUpload(key: string) {
  await Promise.allSettled([
    StorageServicesImpl.remove(key),
    MediasServicesImpl.deleteByKey(key),
  ])
}

// Retire le fichier d'un document supprimé : l'objet S3 puis la ligne `medias`. Un fichier ou une ligne déjà
// absents ne bloquent pas la suppression du document (un second essai après une panne) ; toute autre erreur
// (stockage injoignable) remonte, et le document reste.
async function discardMedia(key: string) {
  try {
    await MediasServicesImpl.deleteWithFileByKey(key)
  } catch (error) {
    if (!(error instanceof NotFound)) throw error
    try {
      await MediasServicesImpl.deleteByKey(key)
    } catch (fallback) {
      if (!(fallback instanceof NotFound)) throw fallback
    }
  }
}

const read = ClientDocumentsReadRepositoriesImpl
const write = ClientDocumentsWriteRepositoriesImpl

export const ClientDocumentsServicesImpl: ClientDocumentsServices = {
  async collections(clientId, query = {}) {
    await AccountsServicesImpl.requirePermission("client:read")
    const params = unwrap(clientDocumentsValidator.validateList(query))
    // Un identifiant de client inconnu ou mal formé ne trouve rien : une page vide, pas une erreur.
    const { rows, total } = await read.findPage(clientId, params)
    return toPaginated(
      rows.map(({ document, media }) => clientDocumentFactory(document, media)),
      total,
      params
    )
  },

  async create(clientId, dto) {
    await AccountsServicesImpl.requirePermission("client:update-documents")
    const data = unwrap(clientDocumentsValidator.validateCreate(dto))
    // Lève NotFound (« Client introuvable. ») : on n'envoie rien sur S3 pour un client qui n'existe pas.
    const client = await ClientsServicesImpl.getById(clientId)

    const extension =
      CLIENT_DOCUMENT_MIME_TYPES[data.file.type as ClientDocumentMimeType]
    const originalName = originalNameFactory(data.file, extension)
    const key = `${KEY_PREFIX}/${crypto.randomUUID()}.${extension}`

    await StorageServicesImpl.put({
      key,
      body: new Uint8Array(await data.file.arrayBuffer()),
      contentType: data.file.type,
    })

    try {
      const media = await MediasServicesImpl.create({
        originalName,
        size: data.file.size,
        mimetype: data.file.type,
        extension,
        key,
      })
      const row = await write.create({
        clientId: client.id,
        mediaId: media.id,
        title: titleFactory(data.title, originalName),
        description: nullIfBlank(data.description),
      })
      return clientDocumentFactory(row, media)
    } catch (error) {
      await discardUpload(key)
      throw error
    }
  },

  async delete(clientId, id) {
    await AccountsServicesImpl.requirePermission("client:update-documents")
    // Un document d'un autre client, inconnu ou déjà supprimé : la même NotFound.
    const row = await read.findById(
      clientId,
      unwrap(clientDocumentsValidator.validateId(id))
    )
    if (!row) throw new NotFound(DOCUMENT_NOT_FOUND)

    // Le fichier d'abord : si le stockage refuse, le document reste et l'action se rejoue.
    await discardMedia(row.media.key)
    if (!(await write.delete(row.document.clientId, row.document.id))) {
      throw new NotFound(DOCUMENT_NOT_FOUND)
    }
  },
}
