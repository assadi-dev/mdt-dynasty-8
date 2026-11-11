import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readFormData } from "@/app/api/api-handlers"
import type { CreateClientDocumentDto } from "@/features/client-documents/dto/schema"
import { ClientDocumentsServicesImpl } from "@/features/client-documents/services"

// POST /api/v1/client/[id]/document  multipart/form-data { file, title?, description? }
// Ajoute un document au client : le fichier (PNG, JPG, WebP, AVIF ou PDF, 5 Mo au plus, tel quel, sans recadrage)
// part sur S3, puis le document est créé en une requête. `title` vide : le nom du fichier sans extension ;
// `description` vide : aucune. Réponse 201 : le `ClientDocument`. 400 : fichier manquant, vide, trop gros ou d'un
// format refusé ; 404 : client inconnu.
export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/client/[id]/document">
) {
  try {
    const { id } = await ctx.params
    const document = await ClientDocumentsServicesImpl.create(
      id,
      await readFormData<CreateClientDocumentDto>(request)
    )
    return NextResponse.json(document, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
