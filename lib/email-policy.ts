// Politique des emails de connexion : un email libre, seul le format est validé, aucune contrainte
// de domaine. Module sans dépendance, comme `password-policy.ts` : `accounts` et `employees`
// l'importent tous deux sans s'importer l'un l'autre (`accounts/dto` lit déjà `employees/dto`).
export const EMAIL_INVALID_MESSAGE = "Adresse email invalide."
