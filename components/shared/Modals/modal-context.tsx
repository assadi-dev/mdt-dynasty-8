"use client"

import { createContext } from "react"

export type ModalSize = "sm" | "md" | "lg"

// Les réglages d'une fenêtre, fournis à `open()`.
export interface ModalOptions {
  // Le contenu : un élément que l'appelant crée avec ses données (`<ClientFormModal client={…} />`).
  components: React.ReactNode
  // Largeur de la fenêtre (`sm` par défaut) : `md` pour une confirmation, `lg` pour un formulaire.
  size?: ModalSize
  // `alertdialog` pour une confirmation qui interrompt l'utilisateur (suppression…) : la
  // fenêtre n'est alors plus fermée par un clic à côté.
  role?: "dialog" | "alertdialog"
  // Pas de fermeture par un clic à côté (Échap ferme toujours) : pour un formulaire qu'un
  // faux clic ne doit pas vider.
  disablePointerDismissal?: boolean
  // Classes ajoutées à la fenêtre, pour ce que `size` ne couvre pas.
  contentClassName?: string
}

export interface ModalContextType {
  isOpen: boolean
  // Posé par le contenu pendant un envoi (`useModalLock`) : Échap et le clic à côté ne ferment
  // plus la fenêtre.
  isLocked: boolean
  // La fenêtre affichée. Elle reste renseignée pendant l'animation de fermeture, puis se vide.
  options: ModalOptions | null
  open: (options: ModalOptions) => void
  close: () => void
  lock: (locked: boolean) => void
}

// `null` hors d'un `ModalProvider` : `useModalController` le refuse au lieu de laisser `open()`
// ne rien faire.
export const modalContext = createContext<ModalContextType | null>(null)
