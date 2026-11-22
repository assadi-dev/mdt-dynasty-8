"use client"

import { XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { DialogClose } from "@/components/ui/dialog"
import { MODAL } from "@/constants/modal"

// Comme `FormModalContent`, mais l'en-tête est libre : `header` est n'importe quel élément
// (`AvatarModalHeader`, `IconModalHeader`, le vôtre). Il doit contenir un `DialogTitle` — c'est
// lui qui nomme la fenêtre — et, si besoin, un `DialogDescription`. Suivent la croix de
// fermeture puis le formulaire (`children`), qui garde ses boutons et se ferme avec `close()` à
// la réussite, jamais sur un échec ; pendant un envoi, il appelle `useModalLock`.
export function CustomFormModalContent({
  header,
  children,
}: {
  header: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <>
      {/* La croix est en haut à droite : l'en-tête lui laisse sa place. */}
      <div className="pr-8">{header}</div>
      <DialogClose
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={MODAL.button.close}
            className="absolute top-4 right-4 text-muted-foreground hover:bg-foreground/8 hover:text-foreground dark:hover:bg-foreground/8"
          />
        }
      >
        <XIcon />
      </DialogClose>
      {children}
    </>
  )
}
