"use client"

import { useQuery } from "@tanstack/react-query"

import type { Employee } from "@/features/employees/dto/schema"

import { fetchEmployeeApi } from "../services/employees.api"
import { EMPLOYEES } from "../services/employees.queries"

// La fiche d'un employé (panneau de détail). `placeholder` : la ligne de la liste, montrée tout de
// suite pendant que la fiche se charge (pas de squelette pour une fiche déjà affichée dans le
// tableau). `enabled: false` : plus de lecture (le panneau qui se referme n'a pas à relire une fiche
// que l'on vient de supprimer).
export function useFetchEmployee(
  id: string,
  placeholder?: Employee,
  enabled = true
) {
  return useQuery({
    queryKey: EMPLOYEES.detail(id),
    queryFn: ({ signal }) => fetchEmployeeApi(id, signal),
    placeholderData: placeholder,
    enabled,
  })
}
