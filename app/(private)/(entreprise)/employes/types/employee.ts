// Ce que l'utilisateur connecté peut faire sur les employés, calculé côté serveur
// (`services/employees.abilities.ts`) : la page masque les boutons refusés, l'API refuse vraiment.
export type EmployeeAbilities = {
  // Ajouter un employé et son compte : `employee:create` et `account:create`.
  canCreate: boolean
  // Modifier la fiche : `employee:update`.
  canUpdate: boolean
  // Changer le grade d'un employé, donc le rôle de son compte : `account:assign-role`.
  canChangeRole: boolean
  // Changer le mot de passe d'un compte : `account:reset-password`.
  canChangePassword: boolean
  // Suspendre un compte : `account:block`.
  canSuspend: boolean
  // Supprimer un employé et son compte : `employee:delete` et `account:delete`.
  canDelete: boolean
}
