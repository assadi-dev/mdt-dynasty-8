// Les trois onglets de la page : les marges (types de transaction), les taxes et les secteurs (les
// zones). L'onglet vit dans l'URL (`?view=taxes`) ; les marges sont l'onglet par défaut.
export const CHARGES_VIEWS = ["margins", "taxes", "zones"] as const
export type ChargesView = (typeof CHARGES_VIEWS)[number]

// Ce que l'utilisateur connecté peut faire sur une ressource, calculé côté serveur
// (`services/charges.abilities.ts`) : la page masque les boutons refusés, l'API refuse vraiment.
export type ResourceAbilities = {
  canRead: boolean
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
}

// Les droits sur les marges : ceux de la ressource, et l'affectation à un secteur. Elle demande de modifier les
// marges **et** de lire les secteurs (le choix en vient) : sans ce second droit, l'action n'est pas proposée.
export type MarginAbilities = ResourceAbilities & {
  canAssignZone: boolean
}

// Les marges (`transaction-type:*`), les taxes (`tax:*`) et les secteurs (`zone:*`) ont chacun leurs droits.
export type ChargesAbilities = {
  margin: MarginAbilities
  tax: ResourceAbilities
  zone: ResourceAbilities
}

// La ressource RBAC de chaque onglet, clé de `ChargesAbilities`.
export const CHARGES_VIEW_RESOURCE = {
  margins: "margin",
  taxes: "tax",
  zones: "zone",
} as const satisfies Record<ChargesView, keyof ChargesAbilities>
