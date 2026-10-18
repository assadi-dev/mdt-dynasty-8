"use client"

import { useContext } from "react"

import { modalContext } from "@/components/shared/Modals/modal-context"

// Ouvre et ferme la fenêtre unique du `ModalProvider` (`components/shared/Modals/`).
// `open({ components: <MonContenu /> })` l'affiche ; le contenu se ferme lui-même avec `close()`.
export function useModalController() {
  const context = useContext(modalContext)
  if (!context) {
    throw new Error(
      "useModalController doit être utilisé sous <ModalProvider>."
    )
  }
  const { isOpen, open, close } = context
  return { isOpen, open, close }
}
