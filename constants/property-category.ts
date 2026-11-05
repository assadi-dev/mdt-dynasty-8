// Textes de l'interface liés aux catégories de biens (`features/property-categories/`), hors titre et
// description de page (ils viennent de `APP_PAGES`). Ne pas confondre avec `PROPERTY_CATEGORIES`, les clés
// de requête.
export const PROPERTY_CATEGORY = {
  table: {
    label: "Liste des catégories de biens",
  },
  // En-têtes des colonnes, aussi affichés dans le menu « Colonnes ».
  column: {
    name: "Catégorie",
    createdAt: "Créée le",
  },
  // « 4 catégories », « 1 catégorie ».
  count: { one: "catégorie", many: "catégories" },
  search: {
    label: "Rechercher une catégorie de bien",
    placeholder: "Nom d'une catégorie…",
  },
  filter: {
    reset: "Effacer la recherche",
  },
  form: {
    createTitle: "Ajouter une catégorie de bien",
    createDescription:
      "Une catégorie regroupe des biens (la Galerie du catalogue s'en sert).",
    editTitle: "Modifier la catégorie de bien",
    editDescription:
      "Le nouveau nom s'applique à tous les biens de cette catégorie.",
    name: "Nom",
    namePlaceholder: "Ex. Coup de cœur",
  },
  success: {
    create: "Catégorie de bien ajoutée.",
    update: "Catégorie de bien modifiée.",
    delete: "Catégorie de bien supprimée.",
    deleteMany: "Catégories de biens supprimées.",
  },
  error: {
    create: "Impossible d'ajouter la catégorie de bien.",
    update: "Impossible de modifier la catégorie de bien.",
    delete: "Impossible de supprimer la catégorie de bien.",
    deleteMany: "Impossible de supprimer les catégories de biens.",
  },
  // Le toast d'une action multiple dont une partie seulement a réussi.
  partial: {
    deleteMany: "Certaines catégories de biens n'ont pas pu être supprimées.",
  },
  // La confirmation de suppression, pour une catégorie (action de ligne) comme pour plusieurs (sélection).
  dialog: {
    deleteTitle: "Supprimer cette catégorie de bien ?",
    deleteManyTitle: "Supprimer",
    deleteDescription:
      "Elle ne sera plus proposée pour un nouveau bien. Les biens existants restent lisibles.",
    deleteManyDescription:
      "Elles ne seront plus proposées pour un nouveau bien. Les biens existants restent lisibles.",
    others: "autres",
  },
  button: {
    create: "Ajouter une catégorie",
    submitCreate: "Ajouter la catégorie",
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
    title: "Aucune catégorie de bien",
    description: "Les catégories ajoutées apparaîtront ici.",
    searchTitle: "Aucun résultat",
    searchDescription:
      "Aucune catégorie de bien ne correspond à votre recherche.",
  },
} as const
