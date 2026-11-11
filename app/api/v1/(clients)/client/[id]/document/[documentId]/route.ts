import { NextResponse, type NextRequest } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { ClientDocumentsServicesImpl } from "@/features/client-documents/services"

// DELETE /api/v1/client/[id]/document/[documentId]
// Supprime un document du client et retire son fichier du stockage. Réponse 204, sans corps ; 404 si le document
// n'existe pas, est déjà supprimé ou n'est pas celui de ce client.
export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/client/[id]/document/[documentId]">
) {
  try {
    const { id, documentId } = await ctx.params
    await ClientDocumentsServicesImpl.delete(id, documentId)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleApiError(error)
  }
}
