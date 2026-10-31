// Ce que l'utilisateur connecté peut faire sur les comptes, calculé côté serveur
// (`services/accounts.abilities.ts`) : la page masque les boutons refusés, l'API refuse vraiment.
export type AccountAbilities = {
  // Créer un compte, avec la fiche qui le porte (la fenêtre d'ajout de la page Employés) :
  // `employee:create` et `account:create`.
  canCreate: boolean
  // Son propre compte (`user.id`) : sa ligne porte « Vous » et n'a pas d'actions (« Mon profil »).
  currentUserId: string
  // Suspendre un compte : `account:suspend`.
  canSuspend: boolean
  // Lever la suspension d'un compte : `account:unsuspend`.
  canLift: boolean
  // Changer le rôle d'un compte : `account:assign-role`.
  canChangeRole: boolean
  // Remplacer le mot de passe d'un compte par un mot de passe généré : `account:reset-password`.
  canResetPassword: boolean
  // Fermer toutes les sessions d'un compte, sur tous ses appareils : `account:revoke-sessions`.
  canRevokeSessions: boolean
  // Modifier la fiche qui porte le compte (« Modifier la fiche » de la page Employés) : `employee:update`.
  canEdit: boolean
  // Supprimer un compte : il part avec sa fiche (archivée), comme sur la page Employés ; le service
  // exige `employee:delete` et `account:delete`.
  canDelete: boolean
}
