"use client"

import { useMutation } from "@tanstack/react-query"

import { checkEmployeeLoginApi } from "../services/employees.api"

// Vérifie côté serveur qu'un identifiant est libre. Une action lancée par un bouton, pas une lecture à
// garder en cache : `useMutation` (`idle` → `pending` → `success` | `error`), que le formulaire remet à
// zéro dès que l'identifiant change (un résultat ne vaut que pour l'identifiant vérifié). Aucune
// invalidation, aucun toast : le résultat se lit dans le bouton et sous le champ (`use-employee-form`).
export function useCheckEmployeeLogin() {
  return useMutation({
    mutationFn: (login: string) => checkEmployeeLoginApi(login),
  })
}
