"use client"

import { parseAsStringLiteral, useQueryState } from "nuqs"

import {
  DEFAULT_PROFILE_TAB,
  PROFILE_TAB_PARAM,
  PROFILE_TABS,
} from "../types/profile"

// Onglet actif dans l'URL (`?onglet=securite`) : le lien se partage et « précédent »
// revient à l'onglet d'avant. L'onglet par défaut n'écrit rien dans l'URL.
export function useProfileTab() {
  return useQueryState(
    PROFILE_TAB_PARAM,
    parseAsStringLiteral(PROFILE_TABS).withDefault(DEFAULT_PROFILE_TAB)
  )
}
