// Clés de requête de la section « Les signatures ». Une seule lecture : les derniers décorateurs inscrits
// (`GET /api/v1/decorators/latest`). `DecoratorsSection` la précharge sous cette clé, le hook la relit.
export const LATEST_DECORATORS = {
  collection: ["decorators", "latest"] as const,
} as const
