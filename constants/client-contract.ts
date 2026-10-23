// Textes des contrats d'un client (fiche client, vue Contrats). Les types, statuts et catégories
// sont indexés par la valeur du modèle (`ContractKind`, `ContractStatus`, `PropertyCategory`) :
// indexer avec une valeur qui n'a pas de texte ne compile pas.
export const CLIENT_CONTRACT = {
  kind: {
    location: "Location LS",
    sale: "Vente",
    prestige: "Prestige",
  },
  status: {
    inProgress: "En cours",
    signed: "Signé",
    done: "Terminé",
    pending: "En attente",
    cancelled: "Annulé",
  },
  category: {
    apartment: "Appartement",
    villa: "Villa",
    loft: "Loft",
    duplex: "Duplex",
  },
  key: "Clé",
  invoice: "Facture",
  noInvoice: "—",
  at: "à",
  // Les menus de la barre : « Tous les types » / « Tous les statuts » (`all`) ou une valeur, puis le
  // tri. `list` et `empty` : « Tous les types » (`all`) ou un type de contrat.
  filters: {
    kind: {
      label: "Type de contrat",
      all: "Tous les types",
      location: "Locations",
      sale: "Ventes",
      prestige: "Prestiges",
    },
    status: {
      label: "Statut du contrat",
      all: "Tous les statuts",
      inProgress: "En cours",
      done: "Terminé",
      cancelled: "Annulé",
    },
    sort: {
      label: "Trier par date de création",
      value: "Date de création",
      desc: "Plus récents d'abord",
      asc: "Plus anciens d'abord",
    },
  },
  list: {
    all: "Contrats du client",
    location: "Locations du client",
    sale: "Ventes du client",
    prestige: "Prestiges du client",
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
    location: {
      title: "Aucune location",
      description: "Les locations de ce client apparaissent ici.",
    },
    sale: {
      title: "Aucune vente",
      description: "Les ventes de ce client apparaissent ici.",
    },
    prestige: {
      title: "Aucun prestige",
      description: "Les contrats prestige de ce client apparaissent ici.",
    },
    searchTitle: "Aucun résultat",
    searchDescription: "Aucun contrat ne correspond à votre recherche.",
  },
} as const
