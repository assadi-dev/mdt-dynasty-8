import { NextResponse, type NextRequest } from "next/server"

import {
  handleApiError,
  readFormData,
  readSearchParams,
} from "@/app/api/api-handlers"
import { type ReceiveUploadDto } from "@/features/uploads/dto/schema"
import { StorageServicesImpl } from "@/features/storage/services"

import { storageRequestValidator } from "../validations"
import { generateS3Key } from "../utils"

// Un fichier reçu s'écrit au singulier (`/upload`), comme toute écriture. L'adresse que donne Uppy à son
// plugin d'envoi : `POST`, `multipart/form-data`, champ `file` (les réglages par défaut du plugin). Le
// dossier de destination du fichier est un paramètre de l'adresse : `?prefix=` + une valeur de
// `S3_STORAGE_PREFIXES` (`core/storage.ts`).

// POST /api/v1/upload?prefix=photos  multipart/form-data { file }
// → 201 { key, originalName, size, mimetype, extension } : `key` est la clé que le fichier aura dans le
// stockage (`photos/1760875200000.jpg`). Il est sur le disque du serveur, pas encore sur S3.
// 400 : fichier absent, vide, trop gros ou d'un format refusé ; dossier manquant ou inconnu.
export async function POST(request: NextRequest) {
  try {
    const { prefix } =
      readSearchParams<Pick<ReceiveUploadDto, "prefix">>(request)

    const { file } = await readFormData<ReceiveUploadDto>(request)

    const { key, bytes, extension } = await generateS3Key(prefix, file)

    const uploaded = await StorageServicesImpl.put({
      key,
      body: bytes,
      contentType: file.type,
    })
    return NextResponse.json(
      {
        key: uploaded.key,
        originalName: file.name,
        size: file.size,
        contentType: file.type,
        extension,
      },
      { status: 201 }
    )
  } catch (error) {
    return handleApiError(error)
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedBody = storageRequestValidator.deleteMany(body)
    if (!validatedBody.success) {
      throw validatedBody.error
    }
    const result = await StorageServicesImpl.removeMany(validatedBody.data.keys)
    return NextResponse.json({ status: 200, result })
  } catch (error) {
    return handleApiError(error)
  }
}
