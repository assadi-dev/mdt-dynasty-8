"use client"

import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"

import { THEME_OPTIONS, type ThemeChoice } from "@/constants/theme"

const subscribe = () => () => {}

function isThemeChoice(value: string | undefined): value is ThemeChoice {
  return THEME_OPTIONS.some((option) => option.value === value)
}

// Thème choisi, gardé par `next-themes` dans le navigateur (cet appareil seulement).
// `theme` vient du stockage local : il diffère du rendu serveur, d'où `null` tant que la page
// n'est pas hydratée (le sélecteur reste vide et grisé, pas de décalage au chargement).
export function useThemePreference() {
  const { theme, setTheme } = useTheme()
  const isHydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )

  return {
    theme: isHydrated && isThemeChoice(theme) ? theme : null,
    isReady: isHydrated,
    setTheme: (choice: ThemeChoice) => setTheme(choice),
  }
}
