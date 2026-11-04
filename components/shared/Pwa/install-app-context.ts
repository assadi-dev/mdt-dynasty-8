"use client"

import { createContext } from "react"

// - checking    : avant la lecture du navigateur (rendu serveur et hydratation)
// - available   : le navigateur propose l'installation, `install()` ouvre sa fenêtre
// - installed   : l'app tourne déjà installée, ou vient de l'être
// - ios         : iPhone / iPad, pas de bouton : l'utilisateur passe par Safari
// - unavailable : rien à proposer (Firefox, Safari sur Mac, refus déjà donné…)
export type InstallStatus =
  | "checking"
  | "available"
  | "installed"
  | "ios"
  | "unavailable"

export interface InstallAppContextType {
  status: InstallStatus
  // Vrai entre l'ouverture de la fenêtre du navigateur et la réponse de l'utilisateur.
  isInstalling: boolean
  // Ouvre la fenêtre d'installation du navigateur. Sans effet hors du statut `available`.
  install: () => Promise<void>
}

export const installAppContext = createContext<InstallAppContextType | null>(
  null
)
