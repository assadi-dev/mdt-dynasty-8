// Textes de l'interface liés aux taxes (`features/taxes/`), hors titre et description de page (ils
// viennent de `APP_PAGES`). Ne pas confondre avec `TAXES`, les clés de requête.
export const TAX = {
  table: {
    label: "Liste des taxes",
  },
  // En-têtes des colonnes, aussi affichés dans le menu « Colonnes ».
  column: {
    name: "Taxe",
    type: "Type",
    value: "Valeur",
    createdAt: "Ajoutée le",
    updatedAt: "Modifiée le",
  },
  // « 3 taxes », « 1 taxe » : le compteur de la vue mobile.
  count: { one: "taxe", many: "taxes" },
  search: {
    label: "Rechercher une taxe",
    placeholder: "Nom ou description…",
  },
  filter: {
    // Le menu « Type » : « Tous les types », puis « Fixe » et « Pourcentage » (`type` plus haut).
    type: {
      label: "Filtrer par type",
      all: "Tous les types",
    },
    reset: "Effacer les filtres",
  },
  // Le type d'une taxe : un montant fixe ajouté au prix, ou un pourcentage du prix.
  type: {
    fixed: "Fixe",
    percent: "Pourcentage",
  },
  form: {
    createTitle: "Ajouter une taxe",
    createDescription: "Un montant ou un taux ajouté au prix.",
    editTitle: "Modifier la taxe",
    editDescription:
      "Les locations et ventes à venir utilisent la nouvelle valeur.",
    name: "Nom",
    namePlaceholder: "Ex. Taxe de vente",
    type: "Type",
    typePlaceholder: "Choisir un type",
    // Le champ de la valeur change avec le type : un taux en %, ou un montant en $.
    value: "Taux",
    valueUnit: "%",
    amount: "Montant",
    amountUnit: "$",
    description: "Description",
    descriptionPlaceholder: "À quoi sert cette taxe ? (facultatif)",
  },
  success: {
    create: "Taxe ajoutée.",
    update: "Taxe modifiée.",
    delete: "Taxe supprimée.",
    deleteMany: "Taxes supprimées.",
  },
  error: {
    create: "Impossible d'ajouter la taxe.",
    update: "Impossible de modifier la taxe.",
    delete: "Impossible de supprimer la taxe.",
    deleteMany: "Impossible de supprimer les taxes.",
  },
  // Le toast d'une action multiple dont une partie seulement a réussi.
  partial: {
    deleteMany: "Certaines taxes n'ont pas pu être supprimées.",
  },
  // La confirmation de suppression, pour une taxe (action de ligne) comme pour plusieurs
  // (sélection).
  dialog: {
    deleteTitle: "Supprimer cette taxe ?",
    deleteManyTitle: "Supprimer",
    deleteDescription:
      "Elle ne sera plus proposée pour une nouvelle location ou vente. L'historique de l'agence reste intact.",
    deleteManyDescription:
      "Elles ne seront plus proposées pour une nouvelle location ou vente. L'historique de l'agence reste intact.",
    others: "autres",
  },
  button: {
    create: "Ajouter une taxe",
    submitCreate: "Ajouter la taxe",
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
    title: "Aucune taxe",
    description: "Les taxes ajoutées apparaîtront ici.",
    searchTitle: "Aucun résultat",
    searchDescription: "Aucune taxe ne correspond à votre recherche.",
  },
  // Une description absente dans une cellule.
  noValue: "—",
} as const
