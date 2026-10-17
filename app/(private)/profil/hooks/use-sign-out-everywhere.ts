"use client"

import { useRouter } from "next/navigation"
import { useTransition } from "react"

import { ROUTES } from "@/lib/routes"
import { toast } from "@/lib/toaster"

import { submitSignOutEverywhere } from "../services/submit"

// Ferme les sessions de tous les appareils, celui-ci compris, puis renvoie vers la
// connexion. Contrairement à `useSignOut` (appareil courant seulement), les autres
// navigateurs perdent leur session eux aussi.
export function useSignOutEverywhere() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const signOutEverywhere = () =>
    startTransition(async () => {
      const result = await submitSignOutEverywhere()
      if (!result.ok) {
        toast.error({
          title: "Déconnexion impossible",
          description: result.message,
        })
        return
      }
      toast.success({
        title: "Vous êtes déconnecté de tous vos appareils",
        description: "Reconnectez-vous pour continuer.",
      })
      router.replace(ROUTES.signIn)
      router.refresh()
    })

  return { signOutEverywhere, isPending }
}
