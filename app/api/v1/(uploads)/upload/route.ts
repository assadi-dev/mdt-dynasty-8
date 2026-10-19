import { NextResponse, type NextRequest } from "next/server"

import {
  handleApiError,
  readFormData,
  readSearchParams,
} from "@/app/api/api-handlers"
import type { ReceiveUploadDto } from "@/features/uploads/dto/schema"
import { UploadsServicesImpl } from "@/features/uploads/services"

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
    const uploaded = await UploadsServicesImpl.receive({
      ...(await readFormData<ReceiveUploadDto>(request)),
      prefix,
    })
    // Le chemin sur le disque reste au serveur : on ne rend que ce que le navigateur a à savoir.
    const { key, originalName, size, mimetype, extension } = uploaded
    return NextResponse.json(
      { key, originalName, size, mimetype, extension },
      { status: 201 }
    )
  } catch (error) {
    return handleApiError(error)
  }
}
