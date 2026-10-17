import { and, eq, isNull } from "drizzle-orm"

import { db } from "@/db"
import { employees } from "@/db/schemas"

import type { IEmployeesWriteRepository } from "../entities/repository"

export const EmployeesWriteRepositoriesImpl: IEmployeesWriteRepository = {
  async updateProfile(employeeId, data) {
    await db
      .update(employees)
      .set(data)
      .where(and(eq(employees.id, employeeId), isNull(employees.deletedAt)))
  },
}
