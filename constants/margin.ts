// Textes de l'interface liés aux marges (les types de transaction : `features/transaction-types/`),
// hors titre et description de page (ils viennent de `APP_PAGES`). Ne pas confondre avec `MARGINS`,
// les clés de requête.
export const MARGIN = {
  table: {
    label: "Liste des marges",
  },
  // En-têtes des colonnes, aussi affichés dans le menu « Colonnes ».
  column: {
    name: "Marge",
    commercialMode: "Commercialisation",
    operator: "Sens",
    value: "Pourcentage",
    createdAt: "Ajoutée le",
    updatedAt: "Modifiée le",
  },
  // Le sens d'une marge : le prix augmente ou baisse du pourcentage.
  operator: {
    increase: "Augmentation",
    decrease: "Réduction",
  },
  // Ce que la marge commercialise : son prix de base est le loyer ou le prix de vente du bien.
  commercialMode: {
    rental: "Location",
    sale: "Vente",
  },
  // « 6 marges », « 1 marge » : le compteur de la vue mobile.
  count: { one: "marge", many: "marges" },
  search: {
    label: "Rechercher une marge",
    placeholder: "Nom d'une marge…",
  },
  filter: {
    operator: {
      label: "Filtrer par sens",
      all: "Tous les sens",
      increase: "Augmentations",
      decrease: "Réductions",
    },
    reset: "Effacer les filtres",
  },
  form: {
    createTitle: "Ajouter une marge",
    createDescription:
      "Un pourcentage ajouté au prix de base, ou retiré de celui-ci.",
    editTitle: "Modifier la marge",
    editDescription:
      "Les locations et ventes à venir utilisent le nouveau pourcentage.",
    name: "Nom",
    namePlaceholder: "Ex. Location LS",
    commercialMode: "Commercialisation",
    rentalHint: "S'applique au loyer du bien.",
    saleHint: "S'applique au prix de vente du bien.",
    operator: "Sens de la marge",
    increaseHint: "Le prix augmente de ce pourcentage.",
    decreaseHint: "Le prix baisse de ce pourcentage.",
    value: "Pourcentage",
    valueUnit: "%",
  },
  success: {
    create: "Marge ajoutée.",
    update: "Marge modifiée.",
    delete: "Marge supprimée.",
    deleteMany: "Marges supprimées.",
  },
  error: {
    create: "Impossible d'ajouter la marge.",
    update: "Impossible de modifier la marge.",
    delete: "Impossible de supprimer la marge.",
    deleteMany: "Impossible de supprimer les marges.",
  },
  // Le toast d'une action multiple dont une partie seulement a réussi.
  partial: {
    deleteMany: "Certaines marges n'ont pas pu être supprimées.",
  },
  // La confirmation de suppression, pour une marge (action de ligne) comme pour plusieurs
  // (sélection).
  dialog: {
    deleteTitle: "Supprimer cette marge ?",
    deleteManyTitle: "Supprimer",
    deleteDescription:
      "Elle ne sera plus proposée pour une nouvelle location ou vente. L'historique de l'agence reste intact.",
    deleteManyDescription:
      "Elles ne seront plus proposées pour une nouvelle location ou vente. L'historique de l'agence reste intact.",
    others: "autres",
  },
  button: {
    create: "Ajouter une marge",
    submitCreate: "Ajouter la marge",
    submitUpdate: "Enregistrer",
    saving: "Enregistrement…",
    delete: "Supprimer",
    deleting: "Suppression…",
    deleteMany: "Supprimer",
  },
  // Le menu « ⋮ » d'une ligne, dans l'ordre d'affichage (la suppression en dernier).
  rowAction: {
    edit: "Modifier",
    delete: "Supprimer",
  },
  empty: {
    title: "Aucune marge",
    description: "Les marges ajoutées apparaîtront ici.",
    searchTitle: "Aucun résultat",
    searchDescription:
      "Aucune marge ne correspond à votre recherche ou à vos filtres.",
  },
} as const
