const COLLECTION = ["roles", "collection"] as const

export const ROLES = {
  // Tous les rôles : la liste n'est pas paginée, `collection` est aussi la clé de la lecture.
  collection: COLLECTION,
  // Les membres d'un rôle : hors du préfixe `collection`, modifier un rôle ne les recharge pas.
  members: (id: string) => ["roles", "members", id] as const,
} as const
