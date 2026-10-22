import { NextResponse } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { EmployeesServicesImpl } from "@/features/employees/services"

// GET /api/v1/employees/grades  → [{ id, name, level, kind }], du plus haut rang au plus bas.
// Les choix du filtre « Grade » de la liste des employés.
export async function GET() {
  try {
    return NextResponse.json(await EmployeesServicesImpl.grades())
  } catch (error) {
    return handleApiError(error)
  }
}
