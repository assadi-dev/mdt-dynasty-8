"use client"

import { XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { CLIENT } from "@/constants/client"

import type { ClientFormTarget } from "../../types/client"
import { ClientForm } from "../form/client-form"

// La fenêtre d'ajout ou de modification d'un client. Rendue dans un portail, hors du shell
// `theme-lux` : elle reprend la classe. Le formulaire est remonté à chaque ouverture (la fenêtre
// démonte son contenu fermée) : un nouvel ajout repart de champs vides.
export function ClientFormDialog({
  target,
  onOpenChange,
}: {
  target: ClientFormTarget
  onOpenChange: (open: boolean) => void
}) {
  const { open, client } = target
  const close = () => onOpenChange(false)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="theme-lux gap-5 p-6 ring-lux-cream/12 sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-lux-cream">
            {client ? CLIENT.form.editTitle : CLIENT.form.createTitle}
          </DialogTitle>
          <DialogDescription className="text-lux-muted">
            {client
              ? CLIENT.form.editDescription
              : CLIENT.form.createDescription}
          </DialogDescription>
        </DialogHeader>
        <DialogClose
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={CLIENT.button.close}
              className="absolute top-4 right-4 text-lux-muted hover:bg-lux-cream/8 hover:text-lux-cream dark:hover:bg-lux-cream/8"
            />
          }
        >
          <XIcon />
        </DialogClose>
        <ClientForm
          key={client?.id ?? "new"}
          client={client}
          onSuccess={close}
          onCancel={close}
        />
      </DialogContent>
    </Dialog>
  )
}
