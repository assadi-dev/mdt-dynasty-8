// Clés de requête de la section « Biens similaires » de la fiche. Racine à part de celle de la fiche (`CATALOG_PROPERTY`) :
// relire la fiche ne recharge pas les biens similaires. `page.tsx` précharge `collection(id)`, le hook la relit.
export const SIMILAR_PROPERTIES = {
  collection: (id: string) => ["similar-properties", "collection", id] as const,
} as const
