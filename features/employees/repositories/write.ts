import { and, eq, gt, isNull, or } from "drizzle-orm"

import { db } from "@/db"
import {
  employeeSectors,
  employeeSuspensions,
  employeeZones,
  employees,
} from "@/db/schemas"

import type { IEmployeesWriteRepository } from "../entities/repository"

const notDeleted = isNull(employees.deletedAt)

function sectorRows(employeeId: string, sectors: string[]) {
  return sectors.map((sector) => ({ employeeId, sector }))
}

function zoneRows(employeeId: string, zoneIds: string[]) {
  return zoneIds.map((zoneId) => ({ employeeId, zoneId }))
}

export const EmployeesWriteRepositoriesImpl: IEmployeesWriteRepository = {
  async updateProfile(employeeId, data) {
    await db
      .update(employees)
      .set(data)
      .where(and(eq(employees.id, employeeId), notDeleted))
  },

  async create(data, sectors, zoneIds) {
    return db.transaction(async (tx) => {
      const [row] = await tx.insert(employees).values(data).returning()
      if (sectors.length > 0) {
        await tx.insert(employeeSectors).values(sectorRows(row.id, sectors))
      }
      if (zoneIds.length > 0) {
        await tx.insert(employeeZones).values(zoneRows(row.id, zoneIds))
      }
      return row
    })
  },

  async update(employeeId, data, sectors, zoneIds) {
    await db.transaction(async (tx) => {
      // `updatedAt` est posé à la main : Drizzle refuse un `set` vide, et changer les seuls
      // secteurs ou l'affectation doit aussi dater la modification.
      await tx
        .update(employees)
        .set({ ...data, updatedAt: new Date() })
        .where(and(eq(employees.id, employeeId), notDeleted))
      if (sectors) {
        await tx
          .delete(employeeSectors)
          .where(eq(employeeSectors.employeeId, employeeId))
        if (sectors.length > 0) {
          await tx
            .insert(employeeSectors)
            .values(sectorRows(employeeId, sectors))
        }
      }
      if (zoneIds) {
        await tx
          .delete(employeeZones)
          .where(eq(employeeZones.employeeId, employeeId))
        if (zoneIds.length > 0) {
          await tx.insert(employeeZones).values(zoneRows(employeeId, zoneIds))
        }
      }
    })
  },

  async setPhoto(employeeId, photoId) {
    await db
      .update(employees)
      .set({ photoId })
      .where(and(eq(employees.id, employeeId), notDeleted))
  },

  // Le compte est déjà supprimé quand on archive : la clé étrangère a remis `userId` à null, on
  // le pose quand même pour une fiche archivée sans passer par là.
  async archive(employeeId) {
    await db
      .update(employees)
      .set({ deletedAt: new Date(), userId: null })
      .where(and(eq(employees.id, employeeId), notDeleted))
  },

  async createSuspension(data) {
    const [row] = await db.insert(employeeSuspensions).values(data).returning()
    return row
  },

  // Une suspension court tant qu'elle n'a pas de fin (durée indéterminée) ou que sa fin est
  // postérieure à `at` : c'est elle que la levée ramène à `at`. Les suspensions déjà échues gardent
  // leur fin.
  async endSuspensions(employeeId, at) {
    await db
      .update(employeeSuspensions)
      .set({ endedAt: at })
      .where(
        and(
          eq(employeeSuspensions.employeeId, employeeId),
          or(
            isNull(employeeSuspensions.endedAt),
            gt(employeeSuspensions.endedAt, at)
          )
        )
      )
  },
}
