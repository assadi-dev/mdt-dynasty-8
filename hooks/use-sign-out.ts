"use client"

import { useRouter } from "next/navigation"
import { useTransition } from "react"

import { authClient } from "@/lib/auth-client"
import { ROUTES } from "@/lib/routes"
import { toast } from "@/lib/toaster"

// Déconnexion de l'appareil courant uniquement : `/sign-out` (Better Auth) supprime la
// session liée au cookie de ce navigateur, les sessions des autres appareils restent
// actives. Tout révoquer relève de `authClient.revokeSessions()`, pas de ce hook.
export function useSignOut() {
  const router = useRouter()
  const [isSigningOut, startSignOut] = useTransition()

  const signOut = () =>
    startSignOut(async () => {
      const { error } = await authClient.signOut()
      if (error) {
        toast.error({
          title: "Déconnexion impossible",
          description: "Réessayez dans un instant.",
        })
        return
      }
      router.replace(ROUTES.signIn)
      router.refresh()
    })

  return { signOut, isSigningOut }
}
