"use client"

import { useMutation } from "@tanstack/react-query"
import { useCallback, useEffect, useRef } from "react"

import { wait } from "@/lib/delay"

import { checkEmployeeLoginApi } from "../services/employees.api"

// Le temps que le bouton « Vérifier » fait attendre avant d'interroger le serveur : le spinner reste à
// l'écran, la requête ne part qu'ensuite.
export const LOGIN_CHECK_DELAY_MS = 1500

// Vérifie côté serveur qu'un identifiant est libre. Une action lancée par un bouton, pas une lecture à
// garder en cache : `useMutation` (`idle` → `pending` → `success` | `error`), que le formulaire remet à
// zéro dès que l'identifiant change (un résultat ne vaut que pour l'identifiant vérifié). Aucune
// invalidation, aucun toast : le résultat se lit dans le bouton et sous le champ (`use-employee-form`).
//
// La requête part `LOGIN_CHECK_DELAY_MS` après le clic. Pendant ce délai la vérification est déjà
// « en attente » (le spinner tourne) et peut être **annulée** (`cancel`) : si l'identifiant change, ou si
// la fenêtre se ferme, la requête ne part pas du tout, au lieu de vérifier un identifiant qui n'est plus
// dans le champ.
export function useCheckEmployeeLogin() {
  const pending = useRef<AbortController | null>(null)

  const mutation = useMutation({
    mutationFn: async (login: string) => {
      const controller = new AbortController()
      pending.current = controller
      const elapsed = await wait(LOGIN_CHECK_DELAY_MS, controller.signal)
      // Annulé pendant l'attente : rien à vérifier (le formulaire a déjà remis la vérification à zéro).
      if (!elapsed) return null
      return checkEmployeeLoginApi(login)
    },
  })

  const cancel = useCallback(() => {
    pending.current?.abort()
    pending.current = null
  }, [])

  // La fenêtre se ferme pendant l'attente : la requête ne part pas.
  useEffect(() => cancel, [cancel])

  return { ...mutation, cancel }
}
