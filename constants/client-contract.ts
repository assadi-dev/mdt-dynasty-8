import { SALE_LOCATION } from "./sale-location"

// Textes des contrats d'un client (fiche client, vue Contrats). Un contrat est une location ou une vente
// (`sale-locations`) : ses statuts sont ceux du tableau des locations et ventes, indexés par la valeur du
// modèle (`SaleLocationStatus`) — indexer avec une valeur qui n'a pas de texte ne compile pas. Le type de bien
// et le type de transaction (« Location LS ») sont des noms lus dans la base, jamais écrits ici.
export const CLIENT_CONTRACT = {
  status: SALE_LOCATION.status,
  // « 2 clés · n° 5049 » : le nombre de clés remises et le numéro de la clé, comme le récapitulatif de la vente.
  keys: SALE_LOCATION.form.summary.keysValue,
  invoice: "Facture",
  noInvoice: "—",
  at: "à",
  // Les menus de la barre : « Tous les types » / « Tous les statuts » (`all`) ou une valeur, puis le
  // tri. Le menu des types propose les locations, les ventes, puis les types de bien de la base.
  filters: {
    kind: {
      label: "Type de contrat",
      all: "Tous les types",
      rental: "Locations",
      sale: "Ventes",
    },
    status: {
      label: "Statut du contrat",
      all: "Tous les statuts",
      ...SALE_LOCATION.status,
    },
    sort: {
      label: "Trier par date de création",
      value: "Date de création",
      desc: "Plus récents d'abord",
      asc: "Plus anciens d'abord",
    },
  },
  // Le nom accessible de la liste : tous les contrats, les locations, les ventes ou un type de bien.
  list: {
    all: "Contrats du client",
    rental: "Locations du client",
    sale: "Ventes du client",
    propertyType: (name: string) => `Contrats du client : ${name}`,
    // Le type choisi n'est pas (ou plus) dans la liste des types.
    unknownType: "ce type de bien",
  },
  search: {
    placeholder: "Rechercher...",
    label: "Rechercher un contrat",
    reset: "Effacer les filtres",
  },
  empty: {
    all: {
      title: "Aucun contrat",
      description: "Les contrats de ce client apparaissent ici.",
    },
    rental: {
      title: "Aucune location",
      description: "Les locations de ce client apparaissent ici.",
    },
    sale: {
      title: "Aucune vente",
      description: "Les ventes de ce client apparaissent ici.",
    },
    propertyType: {
      title: "Aucun contrat de ce type",
      description: "Ce client n'a aucun contrat pour ce type de bien.",
    },
    searchTitle: "Aucun résultat",
    searchDescription: "Aucun contrat ne correspond à votre recherche.",
  },
  // Sans `sale-location:read`, l'onglet ne lit rien : l'API refuserait.
  forbidden: {
    title: "Contrats non accessibles",
    description:
      "Votre rôle ne permet pas de consulter les locations et ventes.",
  },
} as const
