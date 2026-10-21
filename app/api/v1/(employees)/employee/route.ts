import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { CreateEmployeeDto } from "@/features/employees/dto/schema"
import { EmployeesServicesImpl } from "@/features/employees/services"

// POST /api/v1/employee
//   { firstName, lastName, gender, phone, roleId, birthDate?, iban?, sectors?, login?, password? }
// Crée la fiche et son compte de connexion. Réponse 201 : { employee, temporaryPassword } ; le mot
// de passe généré (null si `password` est fourni) n'est rendu qu'une seule fois.
export async function POST(request: NextRequest) {
  try {
    const result = await EmployeesServicesImpl.create(
      await readJsonBody<CreateEmployeeDto>(request)
    )
    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
