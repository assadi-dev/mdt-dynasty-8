"use client"

import { useMemo } from "react"

import { toGradeLabel } from "../services/employees.utils"
import { useFetchEmployeeGrades } from "./use-fetch-employee-grades"

// Les choix du champ « Grade » des formulaires (ajout et modification) : seulement les grades que
// l'utilisateur peut donner (`assignable`), « Stagiaire · Rang 06 ». À la modification, le grade
// actuel de l'employé (`currentRoleId`) reste proposé même si l'utilisateur ne peut pas le donner :
// sans lui, le champ n'afficherait rien. `isReady` : les grades sont chargés.
export function useEmployeeGradeOptions(currentRoleId?: string | null) {
  const { data: grades } = useFetchEmployeeGrades()
  const options = useMemo(
    () =>
      (grades ?? [])
        .filter((grade) => grade.assignable || grade.id === currentRoleId)
        .map((grade) => ({ value: grade.id, label: toGradeLabel(grade) })),
    [grades, currentRoleId]
  )
  return { options, isReady: Boolean(grades) }
}
