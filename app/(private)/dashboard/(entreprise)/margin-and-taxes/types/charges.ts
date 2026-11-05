// Les deux onglets de la page : les marges (types de transaction) et les taxes. L'onglet vit dans
// l'URL (`?view=taxes`) ; les marges sont l'onglet par défaut.
export const CHARGES_VIEWS = ["margins", "taxes"] as const
export type ChargesView = (typeof CHARGES_VIEWS)[number]

// Ce que l'utilisateur connecté peut faire sur une ressource, calculé côté serveur
// (`services/charges.abilities.ts`) : la page masque les boutons refusés, l'API refuse vraiment.
export type ResourceAbilities = {
  canRead: boolean
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
}

// Les marges (`transaction-type:*`) et les taxes (`tax:*`) ont chacune leurs droits.
export type ChargesAbilities = {
  margin: ResourceAbilities
  tax: ResourceAbilities
}
