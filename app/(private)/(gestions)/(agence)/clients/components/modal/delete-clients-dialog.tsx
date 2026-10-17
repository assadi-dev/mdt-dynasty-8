"use client"

import { Loader2Icon, TriangleAlertIcon } from "lucide-react"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { CLIENT } from "@/constants/client"

import { useClientMutation } from "../../hooks/use-client-mutation"
import type { ClientDeleteTarget } from "../../types/client"
import { toDeleteTitle, toFullName } from "../../services/clients.utils"

// Au-delà, la liste des noms se résume en « et N autres ».
const LISTED_NAMES = 5

// Confirmation de suppression, pour un client (action de ligne) comme pour plusieurs (sélection) :
// elle reçoit une liste. Un client passe par `remove`, plusieurs par `removeMany` (deux routes).
// `onDeleted` vide la sélection du tableau. Rendue dans un portail : elle reprend `theme-lux`.
export function DeleteClientsDialog({
  target,
  onOpenChange,
  onDeleted,
}: {
  target: ClientDeleteTarget
  onOpenChange: (open: boolean) => void
  onDeleted: () => void
}) {
  const { open, clients } = target
  const { remove, removeMany } = useClientMutation()
  const isPending = remove.isPending || removeMany.isPending
  const listed = clients.slice(0, LISTED_NAMES)
  const hidden = clients.length - listed.length

  function confirm() {
    const options = {
      onSuccess: () => {
        onOpenChange(false)
        onDeleted()
      },
    }
    if (clients.length === 1) remove.mutate(clients[0].id, options)
    else
      removeMany.mutate(
        clients.map((client) => client.id),
        options
      )
  }

  return (
    <AlertDialog
      open={open}
      // Pas de fermeture en plein envoi : le résultat doit rester visible.
      onOpenChange={(next) => !isPending && onOpenChange(next)}
    >
      <AlertDialogContent className="theme-lux ring-lux-cream/12 data-[size=default]:sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-lux-alert-strong/16 text-lux-alert-soft">
            <TriangleAlertIcon />
          </AlertDialogMedia>
          <AlertDialogTitle>{toDeleteTitle(clients.length)}</AlertDialogTitle>
          <AlertDialogDescription>
            {clients.length > 1
              ? CLIENT.dialog.deleteManyDescription
              : CLIENT.dialog.deleteDescription}
          </AlertDialogDescription>
        </AlertDialogHeader>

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

        <AlertDialogFooter>
          <AlertDialogCancel type="button" disabled={isPending}>
            {CLIENT.button.cancel}
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={confirm}
          >
            {isPending ? <Loader2Icon className="animate-spin" /> : null}
            {isPending ? CLIENT.button.deleting : CLIENT.button.delete}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
