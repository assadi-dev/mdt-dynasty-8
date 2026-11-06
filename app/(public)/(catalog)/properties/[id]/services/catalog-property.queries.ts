// Clés de requête de la fiche publique d'un bien (`GET /api/v1/property/[id]/catalog`). Racine à part de celle des biens du
// back-office (`PROPERTIES`) et de la liste du catalogue (`CATALOG_PROPERTIES`) : ni la même route, ni la même forme.
// `page.tsx` précharge `detail(id)`, le hook la relit.
export const CATALOG_PROPERTY = {
  detail: (id: string) => ["catalog-property", "detail", id] as const,
} as const

// L'adresse lisible d'un repère de la carte (« Prosperity St, Del Perro »), tirée des polygones des rues et des quartiers
// de Los Santos (`findGtaAddress`) : la légende de la section Localisation. Ne dépend que de la position.
export const GTA_ADDRESS = {
  detail: (x: number, y: number) => ["gta-address", x, y] as const,
} as const
