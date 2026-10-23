const COLLECTION = ["properties", "collection"] as const

export const PROPERTIES = {
  // Préfixe de toutes les pages de la future liste des biens : l'invalider après une mutation les
  // recharge toutes. Aucune liste ne le lit encore, mais les mutations le touchent déjà.
  collection: COLLECTION,
  detail: (id: string) => ["properties", "detail", id] as const,
} as const
