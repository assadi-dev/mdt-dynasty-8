import { NextResponse, type NextRequest } from "next/server"

import {
  handleApiError,
  readFormFiles,
  readSearchParams,
} from "@/app/api/api-handlers"
import { StorageServicesImpl } from "@/features/storage/services"
import { type ReceiveUploadDto } from "@/features/uploads/dto/schema"

import { deletePictures, putPictures } from "../utils"
import { storageRequestValidator } from "../validations"

// Les photos reçues s'écrivent au singulier (`/upload/pictures`), comme toute écriture. Un envoi peut porter
// **un ou plusieurs fichiers** (le plugin d'Uppy en mode `bundle`, ou un formulaire à plusieurs champs
// fichier) : ils partent ensemble sur S3 par `StorageServicesImpl.putMany`. Le dossier de destination est un
// paramètre de l'adresse : `?prefix=` + une valeur de `S3_STORAGE_PREFIXES` (`core/storage.ts`).

// POST /api/v1/upload/pictures?prefix=photos  multipart/form-data { file, … }
// → 201 { success: [{ key, originalName, size, contentType, extension }], fail: [{ id, reason, originalName }] }
// `key` est la clé du fichier dans le stockage (`photos/1760875200000.jpg`) ; `fail` liste les fichiers que le
// stockage a refusés (les autres sont écrits). 400 : aucun fichier, format refusé, dossier manquant ou
// inconnu, corps qui n'est pas un formulaire.
export async function POST(request: NextRequest) {
  try {
    const { prefix } =
      readSearchParams<Pick<ReceiveUploadDto, "prefix">>(request)

    const result = await putPictures(prefix, await readFormFiles(request))
    return NextResponse.json(result, { status: 201 })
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
    const result = await deletePictures(validatedBody.data.keys)
    return NextResponse.json(result, { status: 200 })
  } catch (error) {
    return handleApiError(error)
  }
}
