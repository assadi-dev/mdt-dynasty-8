"use client"

import { TriangleAlertIcon } from "lucide-react"
import { useState } from "react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { InputPassword } from "@/components/shared/Inputs/input-password"
import { LUX_FIELD } from "@/components/shared/Inputs/lux-field"
import { ServerErrorAlert } from "@/components/shared/Inputs/server-error-alert"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

import { useDeleteAccountForm } from "../../hooks/use-delete-account-form"

// Confirmation de la suppression du compte : le mot de passe actuel est redemandé. La
// fenêtre est rendue dans un portail, hors du shell `theme-lux` : elle reprend la classe.
// `trigger` est le bouton qui l'ouvre.
export function DeleteAccountModal({
  trigger,
}: {
  trigger: React.ReactElement
}) {
  const [open, setOpen] = useState(false)
  const { form, onSubmit, reset, serverError, isDeleted } =
    useDeleteAccountForm()
  const { isSubmitting } = form.formState
  const isBusy = isSubmitting || isDeleted

  function onOpenChange(next: boolean) {
    // Pas de fermeture en plein envoi : le résultat doit rester visible.
    if (!next && isBusy) return
    setOpen(next)
    if (!next) reset()
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogTrigger render={trigger} />
      <AlertDialogContent className="theme-lux ring-lux-cream/12 data-[size=default]:sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-lux-alert-strong/16 text-lux-alert-soft">
            <TriangleAlertIcon />
          </AlertDialogMedia>
          <AlertDialogTitle>
            Supprimer définitivement votre compte ?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Votre accès est supprimé immédiatement, sur tous vos appareils, et
            ne peut pas être rétabli. Votre fiche employé est archivée : elle
            reste dans l&apos;historique de l&apos;agence.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <ServerErrorAlert message={serverError} />
          <InputPassword
            control={form.control}
            name="currentPassword"
            label="Mot de passe actuel"
            placeholder="Saisissez-le pour confirmer"
            disabled={isBusy}
            {...LUX_FIELD}
          />
          <AlertDialogFooter>
            <AlertDialogCancel type="button" disabled={isBusy}>
              Annuler
            </AlertDialogCancel>
            <Button type="submit" variant="destructive" disabled={isBusy}>
              {isBusy && <LoaderSpinner />}
              {isBusy ? "Suppression…" : "Supprimer mon compte"}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
