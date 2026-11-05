// Textes de l'interface liés aux types de biens (`features/property-types/`), hors titre et description de
// page (ils viennent de `APP_PAGES`). Ne pas confondre avec `PROPERTY_TYPES`, les clés de requête.
export const PROPERTY_TYPE = {
  table: {
    label: "Liste des types de biens",
  },
  // En-têtes des colonnes, aussi affichés dans le menu « Colonnes ».
  column: {
    name: "Type",
    isVisible: "Visibilité",
    createdAt: "Créé le",
  },
  // « 10 types », « 1 type ».
  count: { one: "type", many: "types" },
  search: {
    label: "Rechercher un type de bien",
    placeholder: "Nom d'un type…",
  },
  filter: {
    // Le menu « Visibilité » : « Toutes les visibilités », « Visibles », « Masqués » (`isVisible` dans l'URL).
    visibility: {
      label: "Filtrer par visibilité",
      all: "Tous les types",
      visible: "Visibles",
      hidden: "Masqués",
    },
    reset: "Effacer les filtres",
  },
  // L'interrupteur de visibilité d'une ligne : son nom accessible, puis la bulle (titre, état, action).
  toggle: {
    label: "Visible dans le catalogue",
    on: {
      title: "Visible",
      state: "Ce type figure dans le filtre du catalogue.",
      action: "Cliquez pour le masquer.",
    },
    off: {
      title: "Masqué",
      state: "Ce type n'apparaît pas dans le catalogue.",
      action: "Cliquez pour l'afficher.",
    },
  },
  form: {
    createTitle: "Ajouter un type de bien",
    createDescription: "Un type classe les biens (Appartement, Garage…).",
    editTitle: "Modifier le type de bien",
    editDescription: "Le nouveau nom s'applique à tous les biens de ce type.",
    name: "Nom",
    namePlaceholder: "Ex. Appartement",
    isVisible: "Visible dans le catalogue",
    isVisibleHint:
      "Masqué, le type reste en base mais le catalogue ne le propose plus.",
  },
  success: {
    create: "Type de bien ajouté.",
    update: "Type de bien modifié.",
    delete: "Type de bien supprimé.",
    deleteMany: "Types de biens supprimés.",
    show: "Type de bien visible dans le catalogue.",
    hide: "Type de bien masqué du catalogue.",
    showMany: "Types de biens visibles dans le catalogue.",
    hideMany: "Types de biens masqués du catalogue.",
  },
  error: {
    create: "Impossible d'ajouter le type de bien.",
    update: "Impossible de modifier le type de bien.",
    delete: "Impossible de supprimer le type de bien.",
    deleteMany: "Impossible de supprimer les types de biens.",
    toggle: "Impossible de changer la visibilité du type.",
    visibilityMany: "Impossible de changer la visibilité des types.",
  },
  // Le toast d'une action multiple dont une partie seulement a réussi.
  partial: {
    deleteMany: "Certains types de biens n'ont pas pu être supprimés.",
    visibilityMany: "Certains types de biens n'ont pas pu être mis à jour.",
  },
  // La fenêtre de l'action groupée « Visible » : un interrupteur Oui / Non qui s'applique à tous les types
  // cochés.
  visibilityDialog: {
    title: "Visibilité dans le catalogue",
    description:
      "Choisissez si le type coché apparaît dans le filtre « Type de bien » du catalogue.",
    descriptionMany:
      "Choisissez si les types cochés apparaissent dans le filtre « Type de bien » du catalogue.",
    switchLabel: "Visible dans le catalogue",
    yes: "Oui",
    no: "Non",
    hintYes: "Le type sera proposé aux visiteurs du catalogue.",
    hintYesMany: "Les types seront proposés aux visiteurs du catalogue.",
    hintNo: "Le type n'y figurera plus ; il reste dans la liste de l'agence.",
    hintNoMany:
      "Les types n'y figureront plus ; ils restent dans la liste de l'agence.",
    others: "autres",
  },
  // La confirmation de suppression, pour un type (action de ligne) comme pour plusieurs (sélection).
  dialog: {
    deleteTitle: "Supprimer ce type de bien ?",
    deleteManyTitle: "Supprimer",
    deleteDescription:
      "Il ne sera plus proposé pour un nouveau bien. Les biens existants restent lisibles.",
    deleteManyDescription:
      "Ils ne seront plus proposés pour un nouveau bien. Les biens existants restent lisibles.",
    others: "autres",
  },
  button: {
    create: "Ajouter un type",
    submitCreate: "Ajouter le type",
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
    title: "Aucun type de bien",
    description: "Les types ajoutés apparaîtront ici.",
    searchTitle: "Aucun résultat",
    searchDescription: "Aucun type de bien ne correspond à votre recherche.",
  },
} as const
