// Ce que l'utilisateur connecté peut faire sur les employés, calculé côté serveur
// (`services/employees.abilities.ts`) : la page masque les boutons refusés, l'API refuse vraiment.
export type EmployeeAbilities = {
  // Suspendre un compte : `account:block`.
  canSuspend: boolean
  // Supprimer un employé et son compte : `employee:delete` et `account:delete`.
  canDelete: boolean
}
