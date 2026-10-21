"use client"

import type { Employee } from "@/features/employees/dto/schema"

// Les actions groupées de la barre de sélection. **Pas encore branchées** : elles ne font rien.
// Elles ouvriront leur fenêtre de confirmation (`useModalController`) puis appelleront la mutation
// de la ressource : `suspend` le blocage des comptes (motif et durée, avec la page Comptes),
// `remove` la suppression multiple (`deleteMany`, à écrire côté service et route).
export function useEmployeesSelectionActions() {
  return {
    suspend: (_employees: Employee[]) => {},
    remove: (_employees: Employee[]) => {},
  }
}
