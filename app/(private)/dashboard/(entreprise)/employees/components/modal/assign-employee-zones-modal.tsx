"use client"

import { MapPinIcon } from "lucide-react"
import { useState } from "react"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"

import { useEmployeeMutation } from "../../hooks/use-employee-mutation"
import { ZonesMultiSelect } from "../form/zones-multi-select"
import { EmployeeNamesList } from "./employee-names-list"

// Les mêmes secteurs, quel que soit l'ordre où on les a cochés.
const isSameSet = (a: string[], b: string[]) =>
  a.length === b.length && a.every((id) => b.includes(id))

// Contenu de la fenêtre « Affecter à un secteur », à passer à `useModalController().open()`. Pour un employé (action de
// ligne) comme pour plusieurs (sélection) : elle reçoit une liste, garde l'instantané pris à l'ouverture et nomme les
// employés visés. Le choix **remplace** l'affectation de chacun. Pour un seul employé, le menu part de ses secteurs
// actuels et confirmer exige un changement ; pour plusieurs, il part vide et confirmer exige d'avoir touché au menu. Tout
// décocher retire l'affectation (le bouton devient « Retirer l'affectation »). Un employé passe par `assignZone` (la route
// de la modification), plusieurs par `assignZoneMany` (`POST /employees/zones`). `onAssigned` vide la sélection de la
// page. Le toast part de la mutation ; `mutateAsync` lève en cas d'échec, la fenêtre reste alors ouverte avec le choix fait.
export function AssignEmployeeZonesModal({
  employees,
  onAssigned,
}: {
  employees: Employee[]
  onAssigned?: () => void
}) {
  const { assignZone, assignZoneMany } = useEmployeeMutation()
  const single = employees.length === 1 ? employees[0] : null
  const initial = single ? single.zones.map((zone) => zone.id) : []
  // `null` : le menu n'a pas été touché.
  const [choice, setChoice] = useState<string[] | null>(null)
  const value = choice ?? initial
  const isChanged =
    choice !== null && (single === null || !isSameSet(choice, initial))

  async function confirm() {
    if (choice === null) return
    if (single) await assignZone.mutateAsync({ id: single.id, zoneIds: choice })
    else {
      await assignZoneMany.mutateAsync({
        ids: employees.map((employee) => employee.id),
        zoneIds: choice,
      })
    }
    onAssigned?.()
  }

  return (
    <ConfirmModalContent
      icon={MapPinIcon}
      title={
        single
          ? EMPLOYEE.assignZone.title
          : EMPLOYEE.assignZone.manyTitle(employees.length)
      }
      description={
        single
          ? EMPLOYEE.assignZone.description
          : EMPLOYEE.assignZone.manyDescription
      }
      confirmLabel={
        choice !== null && value.length === 0
          ? EMPLOYEE.button.confirmRemoveZone
          : EMPLOYEE.button.confirmAssignZone
      }
      pendingLabel={EMPLOYEE.button.assigningZone}
      isConfirmDisabled={!isChanged}
      onConfirm={confirm}
    >
      <EmployeeNamesList employees={employees} />
      <ZonesMultiSelect value={value} onChange={setChoice} />
      {choice !== null && value.length === 0 ? (
        <p className="-mt-3 text-xs text-lux-text-dim">
          {EMPLOYEE.assignZone.noneHint}
        </p>
      ) : null}
    </ConfirmModalContent>
  )
}
