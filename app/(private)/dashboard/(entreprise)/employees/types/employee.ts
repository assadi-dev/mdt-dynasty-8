import type { Employee } from "@/features/employees/dto/schema"

// Ce que l'utilisateur connecté peut faire sur les employés, calculé côté serveur
// (`services/employees.abilities.ts`) : la page masque les boutons refusés, l'API refuse vraiment.
export type EmployeeAbilities = {
  // Ajouter un employé et son compte : `employee:create` et `account:create`.
  canCreate: boolean
  // Modifier la fiche : `employee:update`.
  canUpdate: boolean
  // Changer le grade d'un employé, donc le rôle de son compte : `account:assign-role`.
  canChangeRole: boolean
  // Suspendre un compte : `account:suspend`.
  canSuspend: boolean
  // Lever la suspension d'un compte : `account:unsuspend`.
  canLift: boolean
  // Supprimer un employé et son compte : `employee:delete` et `account:delete`.
  canDelete: boolean
  // « Affecter à un secteur » : modifier la fiche (`employee:update`) **et** lire les secteurs (`zone:read` : le choix en
  // vient). Sans ce second droit, l'action n'est pas proposée.
  canAssignZone: boolean
  // « Changer la photo » d'une ligne : `employee:update-photo` (que `employee:*` accorde aussi) ou le rôle système.
  // Chacun change sa propre photo depuis « Mon profil », sans permission.
  canChangePhoto: boolean
}

// Ce que les fenêtres du compte d'un employé (« Suspendre », « Lever la suspension », « Attribuer un
// grade », « Supprimer ») lisent de lui : son id, son nom, sa photo (l'en-tête de la fenêtre) et le rôle de son
// compte. Un `Employee` convient tel quel ;
// la page Comptes ouvre les mêmes fenêtres avec ses propres lignes (`toEmployeeTarget`).
export type EmployeeAccountTarget = Pick<
  Employee,
  "id" | "firstName" | "lastName" | "photoUrl"
> & {
  account: Pick<NonNullable<Employee["account"]>, "role"> | null
}
