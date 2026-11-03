"use client"

import { useEffect, useState, useSyncExternalStore } from "react"

import { INSTALL_APP } from "@/constants/install-app"
import { toast } from "@/lib/toaster"

import {
  installAppContext,
  type InstallStatus,
} from "./install-app-context"
import {
  getInstallEnvironment,
  subscribeInstallEnvironment,
  type InstallEnvironment,
} from "./install-environment"

// Évènement non standard (Chromium : Chrome, Edge, Opera, Samsung Internet).
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

// Le navigateur ne déclenche `beforeinstallprompt` qu'une fois, au chargement : l'écouteur vit donc
// ici, monté pour toute l'app (`components/providers.tsx`), et non dans la page qui affiche le
// bouton, qui le manquerait si on y arrive par un lien. Lire l'état : `useInstallApp`.
export function InstallAppProvider({
  children,
}: {
  children: React.ReactNode
}) {
  // Rendu serveur et hydratation : « checking », puis la vraie valeur (pas de décalage d'hydratation).
  const environment = useSyncExternalStore<InstallEnvironment | "checking">(
    subscribeInstallEnvironment,
    getInstallEnvironment,
    () => "checking"
  )
  const [promptEvent, setPromptEvent] =
    useState<BeforeInstallPromptEvent | null>(null)
  const [justInstalled, setJustInstalled] = useState(false)
  const [isInstalling, setIsInstalling] = useState(false)

  useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      // Garde l'évènement pour l'ouvrir depuis notre bouton (sans cela, Chrome mobile affiche sa
      // propre bannière).
      event.preventDefault()
      setPromptEvent(event as BeforeInstallPromptEvent)
    }
    // Aussi déclenché par une installation depuis le menu du navigateur, pas seulement par le bouton.
    const onAppInstalled = () => {
      setPromptEvent(null)
      setJustInstalled(true)
      toast.success(INSTALL_APP.success.install)
    }
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt)
    window.addEventListener("appinstalled", onAppInstalled)
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt)
      window.removeEventListener("appinstalled", onAppInstalled)
    }
  }, [])

  const install = async () => {
    // Un évènement ne sert qu'une fois : `prompt()` une seconde fois lève.
    if (!promptEvent || isInstalling) return
    setIsInstalling(true)
    try {
      await promptEvent.prompt()
      const { outcome } = await promptEvent.userChoice
      // Accepté : `appinstalled` suit aussitôt (toast compris) ; on marque l'app installée sans
      // attendre, pour ne pas montrer « indisponible » entre les deux.
      if (outcome === "accepted") setJustInstalled(true)
      else toast.info(INSTALL_APP.dismissed)
    } catch {
      toast.error(INSTALL_APP.error.install)
    } finally {
      setPromptEvent(null)
      setIsInstalling(false)
    }
  }

  const status = toStatus(environment, promptEvent !== null, justInstalled)

  return (
    <installAppContext.Provider value={{ status, isInstalling, install }}>
      {children}
    </installAppContext.Provider>
  )
}

function toStatus(
  environment: InstallEnvironment | "checking",
  hasPrompt: boolean,
  justInstalled: boolean
): InstallStatus {
  if (environment === "checking") return "checking"
  if (environment === "installed" || justInstalled) return "installed"
  if (hasPrompt) return "available"
  return environment === "ios" ? "ios" : "unavailable"
}
