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
    isVisible: "Visibilité",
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
  // L'interrupteur de visibilité d'une ligne : son nom accessible, puis la bulle (titre, état, action).
  toggle: {
    label: "Visible dans le catalogue",
    on: {
      title: "Visible",
      state: "Cette catégorie figure dans le catalogue.",
      action: "Cliquez pour la masquer.",
    },
    off: {
      title: "Masquée",
      state: "Cette catégorie n'apparaît pas dans le catalogue.",
      action: "Cliquez pour l'afficher.",
    },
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
    show: "Catégorie de bien visible dans le catalogue.",
    hide: "Catégorie de bien masquée du catalogue.",
    showMany: "Catégories de biens visibles dans le catalogue.",
    hideMany: "Catégories de biens masquées du catalogue.",
  },
  error: {
    create: "Impossible d'ajouter la catégorie de bien.",
    update: "Impossible de modifier la catégorie de bien.",
    delete: "Impossible de supprimer la catégorie de bien.",
    deleteMany: "Impossible de supprimer les catégories de biens.",
    toggle: "Impossible de changer la visibilité de la catégorie.",
    visibilityMany: "Impossible de changer la visibilité des catégories.",
  },
  // Le toast d'une action multiple dont une partie seulement a réussi.
  partial: {
    deleteMany: "Certaines catégories de biens n'ont pas pu être supprimées.",
    visibilityMany:
      "Certaines catégories de biens n'ont pas pu être mises à jour.",
  },
  // La fenêtre de l'action groupée « Visible » : un interrupteur Oui / Non qui s'applique à toutes les
  // catégories cochées.
  visibilityDialog: {
    title: "Visibilité dans le catalogue",
    description:
      "Choisissez si la catégorie cochée apparaît dans le catalogue.",
    descriptionMany:
      "Choisissez si les catégories cochées apparaissent dans le catalogue.",
    switchLabel: "Visible dans le catalogue",
    yes: "Oui",
    no: "Non",
    hintYes: "La catégorie sera proposée aux visiteurs du catalogue.",
    hintYesMany: "Les catégories seront proposées aux visiteurs du catalogue.",
    hintNo:
      "La catégorie n'y figurera plus ; elle reste dans la liste de l'agence.",
    hintNoMany:
      "Les catégories n'y figureront plus ; elles restent dans la liste de l'agence.",
    others: "autres",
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
    // L'action groupée qui ouvre la fenêtre de visibilité, et le bouton de cette fenêtre.
    visibility: "Visible",
    applyVisibility: "Appliquer",
    applying: "Application…",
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
