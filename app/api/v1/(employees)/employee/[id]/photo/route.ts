import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { UpdatePhotoDto } from "@/features/employees/dto/schema"
import { EmployeesServicesImpl } from "@/features/employees/services"

// PATCH /api/v1/employee/[id]/photo  { photoId: string | null }
// Pose une photo déjà envoyée (`photoId`, l'id du média rendu par `POST /api/v1/upload/pictures`, dossier
// `photos/employees`) ou la retire (`null`). L'ancienne photo est supprimée du stockage. L'employé change la
// sienne sans permission ; tout autre exige `employee:update-photo` (ou `employee:*`) et un rang inférieur, le rôle
// système tout (403 sinon). Réponse 200 : l'employé.
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/employee/[id]/photo">
) {
  try {
    const { id } = await ctx.params
    const employee = await EmployeesServicesImpl.updatePhoto(
      id,
      await readJsonBody<UpdatePhotoDto>(request)
    )
    return NextResponse.json(employee)
  } catch (error) {
    return handleApiError(error)
  }
}
