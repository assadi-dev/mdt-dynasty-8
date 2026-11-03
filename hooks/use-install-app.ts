"use client"

import { useContext } from "react"

import { installAppContext } from "@/components/shared/Pwa/install-app-context"

// État de l'installation de l'app (PWA) et son déclencheur : `status` (`available`, `installed`,
// `ios`…), `install()` qui ouvre la fenêtre d'installation du navigateur, `isInstalling`.
// L'écouteur du navigateur vit dans `InstallAppProvider` (`components/shared/Pwa/`).
export function useInstallApp() {
  const context = useContext(installAppContext)
  if (!context) {
    throw new Error("useInstallApp doit être utilisé sous <InstallAppProvider>.")
  }
  return context
}
