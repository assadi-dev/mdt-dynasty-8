"use client"

import { Trash2Icon } from "lucide-react"

import { ActionBarItem } from "@/components/ui/action-bar"
import { LINK } from "@/constants/link"
import type { Link } from "@/features/links/dto/schema"

// Action groupée « Supprimer la sélection » de la barre flottante. Elle ne supprime pas elle-même :
// la confirmation est une fenêtre (`DeleteLinksModal`), donc `preventDefault` garde la barre et la
// sélection pendant que la page ouvre la fenêtre. La sélection ne contient que des liens
// personnels : les liens de l'agence ne se cochent pas.
export function RemoveLinksAction({
  links,
  onRequest,
}: {
  links: Link[]
  onRequest: (links: Link[]) => void
}) {
  return (
    <ActionBarItem
      variant="destructive"
      onSelect={(event) => {
        event.preventDefault()
        onRequest(links)
      }}
    >
      <Trash2Icon />
      {LINK.button.deleteMany}
    </ActionBarItem>
  )
}
