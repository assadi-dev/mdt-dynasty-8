"use client"

import { MapPinIcon } from "lucide-react"
import { useState } from "react"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { MARGIN } from "@/constants/margin"
import type { TransactionType } from "@/features/transaction-types/dto/schema"

import { useMarginMutation } from "../../hooks/use-margin-mutation"
import { NO_ZONE_CHOICE, ZoneSelect } from "../form/zone-select"
import { MarginNamesList } from "./margin-names-list"

// Contenu de la fenêtre « Affecter à un secteur », à passer à `useModalController().open()`. Pour une marge
// (action de ligne) comme pour plusieurs (sélection) : elle reçoit une liste, garde l'instantané pris à
// l'ouverture et nomme les marges visées. Le choix part vide : confirmer exige un secteur (ou « Aucun secteur »,
// qui détache les marges). Une marge passe par `assignZone` (la route de la modification), plusieurs par
// `assignZoneMany` (`POST /transaction-types/zone`). `onAssigned` vide la sélection de la page. Le toast part de la
// mutation ; `mutateAsync` lève en cas d'échec, la fenêtre reste alors ouverte avec le choix fait.
export function AssignMarginZoneModal({
  margins,
  onAssigned,
}: {
  margins: TransactionType[]
  onAssigned?: () => void
}) {
  const { assignZone, assignZoneMany } = useMarginMutation()
  const [choice, setChoice] = useState<string | null>(null)
  const single = margins.length === 1 ? margins[0] : null
  const isDetaching = choice === NO_ZONE_CHOICE

  async function confirm() {
    if (choice === null) return
    const zoneId = isDetaching ? null : choice
    if (single) await assignZone.mutateAsync({ id: single.id, zoneId })
    else {
      await assignZoneMany.mutateAsync({
        ids: margins.map((margin) => margin.id),
        zoneId,
      })
    }
    onAssigned?.()
  }

  return (
    <ConfirmModalContent
      icon={MapPinIcon}
      title={
        single
          ? MARGIN.assignZone.title
          : MARGIN.assignZone.manyTitle(margins.length)
      }
      description={
        single
          ? MARGIN.assignZone.description
          : MARGIN.assignZone.manyDescription
      }
      confirmLabel={
        isDetaching
          ? MARGIN.button.confirmRemoveZone
          : MARGIN.button.confirmAssignZone
      }
      pendingLabel={MARGIN.button.assigning}
      isConfirmDisabled={choice === null}
      onConfirm={confirm}
    >
      <MarginNamesList margins={margins} />
      <ZoneSelect
        value={choice}
        onChange={setChoice}
        currentValue={single ? (single.zone?.id ?? NO_ZONE_CHOICE) : undefined}
      />
    </ConfirmModalContent>
  )
}
