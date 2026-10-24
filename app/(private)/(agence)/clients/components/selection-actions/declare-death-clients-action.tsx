"use client"

import { SkullIcon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { CLIENT } from "@/constants/client"
import type { Client } from "@/features/clients/dto/schema"

// Action groupée « Décès » de la barre flottante (icône tête de mort). Elle ne modifie rien
// elle-même : la déclaration est une fenêtre (`DeclareDeathModal`), donc `preventDefault` garde la
// barre et la sélection pendant que la page ouvre la fenêtre.
export function DeclareDeathClientsAction({
  clients,
  onRequest,
}: {
  clients: Client[]
  onRequest: (clients: Client[]) => void
}) {
  return (
    <ActionBarItem
      onSelect={(event) => {
        event.preventDefault()
        onRequest(clients)
      }}
    >
      <SkullIcon />
      {CLIENT.button.declareDeath}
    </ActionBarItem>
  )
}
