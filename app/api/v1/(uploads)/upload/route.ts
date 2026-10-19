import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readFormData } from "@/app/api/api-handlers"
import type { ReceiveUploadDto } from "@/features/uploads/dto/schema"
import { UploadsServicesImpl } from "@/features/uploads/services"

// Un fichier reçu s'écrit au singulier (`/upload`), comme toute écriture. L'adresse que donne Uppy à son
// plugin d'envoi : `POST`, `multipart/form-data`, champ `file` (les réglages par défaut du plugin).

// POST /api/v1/upload  multipart/form-data { file }
// → 201 { key, originalName, size, mimetype, extension } : le fichier est sur le disque du serveur, à
// `chunk/{key}`, pas encore sur S3. 400 : fichier absent, vide, trop gros ou d'un format refusé.
export async function POST(request: NextRequest) {
  try {
    const uploaded = await UploadsServicesImpl.receive(
      await readFormData<ReceiveUploadDto>(request)
    )
    const { savedPath, ...rest } = uploaded
    const path = request.nextUrl.searchParams.get("path")
    const storageKey = path ? `${path}/${rest.key}` : savedPath
    return NextResponse.json({ ...rest, key: storageKey }, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
