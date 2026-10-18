"use client"

import { Trash2Icon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { CLIENT } from "@/constants/client"
import type { Client } from "@/features/clients/dto/schema"

// Action groupée « Supprimer la sélection » de la barre flottante. Elle ne supprime pas ellemême :
// la confirmation est une modale (`DeleteClientsDialog`), donc `preventDefault` garde la barre
// et la sélection pendant que la page ouvre la modale.
export function RemoveClientsAction({
  clients,
  onRequest,
}: {
  clients: Client[]
  onRequest: (clients: Client[]) => void
}) {
  return (
    <ActionBarItem
      variant="destructive"
      onSelect={(event) => {
        event.preventDefault()
        onRequest(clients)
      }}
    >
      <Trash2Icon />
      {CLIENT.button.deleteMany}
    </ActionBarItem>
  )
}
