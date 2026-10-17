// Textes des contrats d'un client (fiche client, onglets Locations et Ventes). Les types, statuts
// et catégories sont indexés par la valeur du modèle (`ContractKind`, `ContractStatus`,
// `PropertyCategory`) : indexer avec une valeur qui n'a pas de texte ne compile pas.
export const CLIENT_CONTRACT = {
  kind: {
    location: "Location LS",
    sale: "Vente",
  },
  status: {
    inProgress: "En cours",
    signed: "Signé",
    done: "Terminé",
    pending: "En attente",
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
  list: {
    location: "Locations du client",
    sale: "Ventes du client",
  },
  search: {
    placeholder: "Rechercher...",
    label: "Rechercher un contrat",
    reset: "Effacer la recherche",
  },
  empty: {
    location: {
      title: "Aucune location",
      description: "Les locations de ce client apparaissent ici.",
    },
    sale: {
      title: "Aucune vente",
      description: "Les ventes de ce client apparaissent ici.",
    },
    searchTitle: "Aucun résultat",
    searchDescription: "Aucun contrat ne correspond à votre recherche.",
  },
} as const
