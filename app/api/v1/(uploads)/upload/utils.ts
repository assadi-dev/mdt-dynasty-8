import { BadRequest } from "@/core/http/http-errors"
import { S3_STORAGE_PREFIXES } from "@/core/storage"
import { StorageServicesImpl } from "@/features/storage/services"
import {
  UPLOAD_MIME_TYPES,
  isUploadMimeType,
  type UploadedPicture,
  type UploadPicturesResult,
} from "@/features/uploads/dto/schema"
import { storageRequestValidator } from "./validations"
import { MediasServicesImpl } from "@/features/medias/services"
import type { Media } from "@/features/medias/dto/schema"
import { createMediaFactory } from "./factory/media-factory"

const MEDIA_NOT_SAVED = "Impossible d'enregistrer le fichier."

const STORAGE_PREFIXES: readonly string[] = Object.values(S3_STORAGE_PREFIXES)
const ACCEPTED_FORMATS = Object.values(UPLOAD_MIME_TYPES)
  .map((extension) => extension.toUpperCase())
  .join(", ")

// La clé qu'aura un fichier dans le stockage : `{prefix}/{timestamp}.{extension}` (« photos/decorators/1760875200000.jpg »,
// « photos/properties/1760875200000.jpg »).
// Le dossier vient de la liste fermée `S3_STORAGE_PREFIXES` et l'extension du type MIME vérifié, jamais du
// nom envoyé par le navigateur. `timestamp` : la milliseconde du nom (maintenant par défaut).
export const generateS3Key = async (
  prefix: string,
  file: File,
  timestamp = Date.now()
) => {
  if (!STORAGE_PREFIXES.includes(prefix)) {
    throw new BadRequest(
      prefix ? "Dossier de stockage inconnu." : "Dossier de stockage manquant."
    )
  }
  if (!isUploadMimeType(file.type)) {
    throw new BadRequest(`Format non accepté (${ACCEPTED_FORMATS}).`)
  }
  const extension = UPLOAD_MIME_TYPES[file.type]
  const bytes = new Uint8Array(await file.arrayBuffer())
  const key = `${prefix}/${timestamp}.${extension}`
  return { key, bytes, extension }
}

// Envoie plusieurs fichiers d'un coup sur S3 (`StorageServicesImpl.putMany`), crée la ligne `medias` de chacun
// de ceux qui sont écrits, et rend, fichier par fichier, ce que le navigateur a à savoir : l'id du média, la
// clé de stockage, le nom d'origine, la taille, le type.
// Les clés partent de la milliseconde de réception et prennent chacune la suivante (`+ rang`) : deux fichiers
// d'une même requête ne portent jamais la même clé, `putMany` refuserait la demande. Un fichier refusé par
// le stockage est en `fail` avec son nom d'origine (le navigateur ne connaît pas la clé qu'on lui avait
// donnée) ; les autres sont écrits.
// Un fichier écrit dont la ligne `medias` n'a pas pu être créée (session absente, clé déjà prise, base en
// panne) n'est pas un succès : un objet sans ligne, plus rien ne le retrouverait. Il est retiré du stockage
// et rendu en `fail`, comme un refus.
export const putPictures = async (
  prefix: string,
  files: File[]
): Promise<UploadPicturesResult> => {
  const stamp = Date.now()
  const prepared = await Promise.all(
    files.map(async (file, index) => ({
      file,
      ...(await generateS3Key(prefix, file, stamp + index)),
    }))
  )

  const { success, fail } = await StorageServicesImpl.putMany(
    prepared.map(({ key, bytes, file }) => ({
      key,
      body: bytes,
      contentType: file.type,
    }))
  )

  const byKey = new Map(prepared.map((entry) => [entry.key, entry]))

  // Une ligne `medias` pour chaque fichier que le stockage a réellement écrit (`success`) : un fichier
  // refusé (`fail`) n'existe pas sur S3, il n'a pas de ligne.
  const saved: UploadedPicture[] = []
  const unsaved: { key: string; originalName: string }[] = []
  for (const { key } of success) {
    const origin = byKey.get(key)
    if (!origin) continue
    const { file, extension } = origin
    const media = await saveMediasInDb(origin)
    if (media) {
      saved.push({
        id: media.id,
        key,
        originalName: file.name,
        size: file.size,
        contentType: file.type,
        extension,
      })
    } else {
      unsaved.push({ key, originalName: file.name })
    }
  }
  if (unsaved.length > 0) await discardFromStorage(unsaved.map((u) => u.key))

  return {
    success: saved,
    fail: [
      ...fail.flatMap(({ id, reason }) => {
        const origin = byKey.get(id)
        return origin ? [{ id, reason, originalName: origin.file.name }] : []
      }),
      ...unsaved.map(({ key, originalName }) => ({
        id: key,
        reason: MEDIA_NOT_SAVED,
        originalName,
      })),
    ],
  }
}

export const deletePictures = async (keys: string[]) => {
  try {
    const result = await deleteMediaFromDb(keys)
    return result
  } catch (error) {
    console.log("*** error deleting media : ", keys, error)
  }
}

// Media Callbacks //

// Retire du stockage des fichiers dont la ligne n'a pas pu être créée. Au mieux : un échec est journalisé, il
// ne fait pas échouer la réponse (le fichier est déjà rendu en échec au navigateur).
const discardFromStorage = async (keys: string[]) => {
  try {
    const { fail } = await StorageServicesImpl.removeMany(keys)
    if (fail.length > 0) {
      console.log("*** files without media left in storage : ", fail)
    }
  } catch (error) {
    console.log("*** error removing files without media : ", keys, error)
  }
}

const saveMediasInDb = async (entry: unknown) => {
  try {
    const validatedEntry = storageRequestValidator.saveMedia(entry)
    if (!validatedEntry.success) {
      throw validatedEntry.error
    }
    const createdMedia = await MediasServicesImpl.create(
      createMediaFactory(validatedEntry.data)
    )
    createdAnnouncement(createdMedia)
    return createdMedia
  } catch (error) {
    console.log("*** error saving media : ", entry, error)
  }
}

const deleteMediaFromDb = async (keys: string[]) => {
  try {
    const result = await MediasServicesImpl.deleteManyByKeys({ keys })
    await Promise.allSettled(
      result.success.map((key) => deleteAnnouncement(key))
    )
    return result
  } catch (error) {
    console.log("*** error deleting media : ", keys, error)
  }
}

// Announcement Callbacks //

const createdAnnouncement = (media: Media) => {
  console.log(
    "*** created media : ",
    media.originalName,
    "has been created successfully in DB with Id : ",
    media.id
  )
}

const deleteAnnouncement = (key: string) => {
  console.log("*** media : ", key, "has been deleted successfully from DB")
}
