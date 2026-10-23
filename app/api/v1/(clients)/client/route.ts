import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { CreateClientDto } from "@/features/clients/dto/schema"
import { ClientsServicesImpl } from "@/features/clients/services"

// POST /api/v1/client  { firstName, lastName, gender, phone?, isDead? }
export async function POST(request: NextRequest) {
  try {
    const client = await ClientsServicesImpl.create(
      await readJsonBody<CreateClientDto>(request)
    )
    return NextResponse.json(client, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
