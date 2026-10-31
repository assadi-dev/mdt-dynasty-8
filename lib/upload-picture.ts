import { BadRequest, readHttpError } from "@/core/http/http-errors"
import { S3_STORAGE_PREFIXES } from "@/core/storage"
import { UploadPicturesResultSchema } from "@/features/uploads/dto/schema"

const UPLOAD_URL = `/api/v1/upload/pictures?prefix=${S3_STORAGE_PREFIXES.pictures}`

// Envoie une photo au stockage (`POST /api/v1/upload/pictures`) et rend l'id du média créé, celui qu'une
// entité attend pour sa photo (`photoId`). Le serveur a déjà créé la ligne `medias` quand il répond « écrit ».
// Lève si la route refuse (`readHttpError` : 4xx avec son message, ou `InternalError`), ou si le stockage a
// refusé le fichier (`BadRequest` avec sa raison). Les photos d'un bien ont leur propre envoi, par lot
// (`properties.api.ts`) ; celui-ci sert aux entités qui n'ont qu'une photo (décorateur, employé, profil).
export async function uploadPictureApi(
  file: File,
  signal?: AbortSignal
): Promise<{ id: string }> {
  const form = new FormData()
  form.append("file", file)
  const response = await fetch(UPLOAD_URL, {
    method: "POST",
    body: form,
    signal,
  })
  if (!response.ok) throw await readHttpError(response)

  const { success, fail } = UploadPicturesResultSchema.parse(
    await response.json()
  )
  const stored = success[0]
  if (!stored) throw new BadRequest(fail[0]?.reason ?? "Photo non enregistrée.")
  return { id: stored.id }
}
