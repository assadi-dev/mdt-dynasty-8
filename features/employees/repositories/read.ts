import { and, asc, eq, isNull } from "drizzle-orm"

import { db } from "@/db"
import { employeeSectors, employees } from "@/db/schemas"

import type { IEmployeesReadRepository } from "../entities/repository"

export const EmployeesReadRepositoriesImpl: IEmployeesReadRepository = {
  async findByUserId(userId) {
    const [row] = await db
      .select()
      .from(employees)
      .where(and(eq(employees.userId, userId), isNull(employees.deletedAt)))
      .limit(1)
    return row ?? null
  },

  async findSectors(employeeId) {
    const rows = await db
      .select({ sector: employeeSectors.sector })
      .from(employeeSectors)
      .where(eq(employeeSectors.employeeId, employeeId))
      .orderBy(asc(employeeSectors.sector))
    return rows.map((row) => row.sector)
  },
}
