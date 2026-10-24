import { NextResponse, type NextRequest } from "next/server"

import {
  handleApiError,
  readJsonBody,
  readSearchParams,
} from "@/app/api/api-handlers"
import type { DeleteRoleDto, UpdateRoleDto } from "@/features/roles/dto/schema"
import { RolesServicesImpl } from "@/features/roles/services"

// PATCH /api/v1/role/[id]  { name?, permissions? }
// Modification partielle : `permissions` remplace la liste entière des actions (`role:update`).
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/role/[id]">
) {
  try {
    const { id } = await ctx.params
    const role = await RolesServicesImpl.update(
      id,
      await readJsonBody<UpdateRoleDto>(request)
    )
    return NextResponse.json(role)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/role/[id]?reassignToId=…  → 204, sans corps (`role:delete`, Admin seulement).
// `reassignToId` : le rôle que reçoivent les membres, obligatoire s'il y en a (400 sinon).
export async function DELETE(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/role/[id]">
) {
  try {
    const { id } = await ctx.params
    await RolesServicesImpl.delete(id, readSearchParams<DeleteRoleDto>(request))
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleApiError(error)
  }
}
