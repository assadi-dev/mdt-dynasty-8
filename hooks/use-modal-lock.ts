"use client"

import { useContext, useEffect } from "react"

import { modalContext } from "@/components/shared/Modals/modal-context"

// Tant que `locked` est vrai (un envoi est en cours), la fenêtre ne se ferme ni par Échap ni par
// un clic à côté : le résultat reste visible. Sans effet hors d'un `ModalProvider`.
export function useModalLock(locked: boolean) {
  const lock = useContext(modalContext)?.lock

  useEffect(() => {
    if (!lock) return
    lock(locked)
    return () => lock(false)
  }, [lock, locked])
}
