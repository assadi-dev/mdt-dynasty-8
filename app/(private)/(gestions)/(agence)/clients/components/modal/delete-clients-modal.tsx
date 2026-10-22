"use client"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { CLIENT } from "@/constants/client"
import type { Client } from "@/features/clients/dto/schema"
import { toFullName } from "@/lib/full-name"

import { useClientMutation } from "../../hooks/use-client-mutation"
import { toDeleteTitle } from "../../services/clients.utils"

// Au-delà, la liste des noms se résume en « et N autres ».
const LISTED_NAMES = 5

// Contenu de la confirmation de suppression, à ouvrir avec `role: "alertdialog"`. Pour un client
// (action de ligne) comme pour plusieurs (sélection) : elle reçoit une liste. Un client passe par
// `remove`, plusieurs par `removeMany` (deux routes). `onDeleted` vide la sélection de la page.
// Le toast part de la mutation ; `mutateAsync` lève en cas d'échec, la fenêtre reste alors ouverte.
export function DeleteClientsModal({
  clients,
  onDeleted,
}: {
  clients: Client[]
  onDeleted: () => void
}) {
  const { remove, removeMany } = useClientMutation()
  const listed = clients.slice(0, LISTED_NAMES)
  const hidden = clients.length - listed.length

  async function confirm() {
    if (clients.length === 1) await remove.mutateAsync(clients[0].id)
    else await removeMany.mutateAsync(clients.map((client) => client.id))
    onDeleted()
  }

  return (
    <ConfirmModalContent
      tone="destructive"
      title={toDeleteTitle(clients.length)}
      description={
        clients.length > 1
          ? CLIENT.dialog.deleteManyDescription
          : CLIENT.dialog.deleteDescription
      }
      confirmLabel={CLIENT.button.delete}
      pendingLabel={CLIENT.button.deleting}
      onConfirm={confirm}
    >
      <ul className="flex flex-col gap-1 rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm text-lux-text-soft">
        {listed.map((client) => (
          <li key={client.id}>{toFullName(client)}</li>
        ))}
        {hidden > 0 ? (
          <li className="text-lux-text-dim">
            + {hidden} {CLIENT.dialog.others}
          </li>
        ) : null}
      </ul>
    </ConfirmModalContent>
  )
}
