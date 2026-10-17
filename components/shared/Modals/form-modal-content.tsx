"use client"

import { XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { DialogClose } from "@/components/ui/dialog"
import { MODAL } from "@/constants/modal"

import { ModalHeader } from "./modal-header"

// Contenu d'une fenêtre qui porte un formulaire, à passer à `useModalController().open()` :
// titre, description, croix de fermeture, puis le formulaire (`children`). Le formulaire garde
// ses boutons et se ferme avec `close()` à la réussite, jamais sur un échec. Pendant un envoi,
// il appelle `useModalLock` pour que la fenêtre ne se ferme pas.
export function FormModalContent({
  title,
  description,
  children,
}: {
  title: string
  description?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <>
      <ModalHeader title={title} description={description} />
      <DialogClose
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={MODAL.button.close}
            className="absolute top-4 right-4 text-lux-muted hover:bg-lux-cream/8 hover:text-lux-cream dark:hover:bg-lux-cream/8"
          />
        }
      >
        <XIcon />
      </DialogClose>
      {children}
    </>
  )
}
