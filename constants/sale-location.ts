// Textes de l'interface liés aux locations et ventes (`features/sale-locations/`), hors titre et
// description de page (ils viennent de `APP_PAGES`). Ne pas confondre avec `SALE_LOCATIONS`, les clés de
// requête.
export const SALE_LOCATION = {
  table: {
    label: "Liste des locations et ventes",
  },
  // En-têtes des colonnes, aussi affichés dans le menu « Colonnes ».
  column: {
    property: "Bien",
    price: "Prix · Type",
    client: "Client",
    seller: "Vendeur",
    keyNumber: "N° clé",
    invoiceNumber: "N° facture",
    date: "Date",
    status: "Statut",
  },
  // Les cinq statuts de la V1 : un mot, jamais la couleur seule.
  status: {
    ongoing: "En cours",
    terminated: "Résilié",
    search: "Perquisition",
    missing: "Disparition",
    deceased: "Décès",
  },
  // Ce que dit la case d'une cellule sans valeur (pas de facture).
  noValue: "—",
  search: {
    label: "Rechercher une location ou une vente",
    placeholder: "Rechercher un bien, un client, un n° de clé…",
  },
  filter: {
    button: "Filtres",
    title: "Filtres",
    close: "Fermer les filtres",
    // Lu par les technologies d'assistance après « Filtres » : la pastille de 18 px est visuelle.
    active: (count: number) =>
      count === 1 ? ", 1 filtre actif" : `, ${count} filtres actifs`,
    category: { label: "Catégorie", all: "Toutes les catégories" },
    type: { label: "Type", all: "Tous les types" },
    status: { label: "Statut", all: "Tous les statuts" },
    reset: "Réinitialiser",
    apply: "Appliquer",
  },
  success: {
    delete: "Location ou vente supprimée.",
    deleteMany: "Locations et ventes supprimées.",
  },
  error: {
    delete: "Impossible de supprimer la location ou la vente.",
    deleteMany: "Impossible de supprimer les locations et ventes.",
  },
  // Le toast d'une action multiple dont une partie seulement a réussi.
  partial: {
    deleteMany: "Certaines locations ou ventes n'ont pas pu être supprimées.",
  },
  // La confirmation de suppression, pour une transaction (action de ligne) comme pour plusieurs
  // (sélection).
  dialog: {
    deleteTitle: "Supprimer cette location ou vente ?",
    deleteManyTitle: "Supprimer",
    plural: "locations ou ventes",
    deleteDescription:
      "Elle sera retirée de la liste. Le bien ne change pas de disponibilité.",
    deleteManyDescription:
      "Elles seront retirées de la liste. Les biens ne changent pas de disponibilité.",
    others: "autres",
  },
  button: {
    delete: "Supprimer",
    deleting: "Suppression…",
    deleteMany: "Supprimer",
  },
  // Le menu « ⋮ » d'une ligne, dans l'ordre d'affichage (la suppression en dernier).
  rowAction: {
    delete: "Supprimer",
  },
  empty: {
    title: "Aucune location ni vente",
    description: "Les locations et ventes enregistrées apparaîtront ici.",
    searchTitle: "Aucun résultat",
    searchDescription:
      "Aucune location ou vente ne correspond à votre recherche ou à vos filtres.",
    resetFilters: "Effacer la recherche et les filtres",
  },
} as const
