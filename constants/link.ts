// Textes de l'interface liés aux liens utiles, hors titre et description de page (ils viennent de
// `APP_PAGES`). `success` / `error` : toasts d'une action, une clé par action. L'erreur reste
// générique ; le détail d'un refus (4xx) s'ajoute en description (`userFacingMessage`).
export const LINK = {
  success: {
    create: "Lien ajouté.",
    update: "Lien mis à jour.",
    delete: "Lien supprimé.",
    deleteMany: "Liens supprimés.",
  },
  error: {
    create: "Impossible d'ajouter le lien.",
    update: "Impossible de mettre à jour le lien.",
    delete: "Impossible de supprimer le lien.",
    deleteMany: "Impossible de supprimer les liens.",
  },
  partial: {
    deleteMany: "Certains liens n'ont pas pu être supprimés.",
  },
  button: {
    create: "Ajouter un lien",
    // Le bouton de la fenêtre d'ajout (la barre d'outils, elle, dit « Ajouter un lien »).
    submitCreate: "Ajouter le lien",
    update: "Enregistrer",
    delete: "Supprimer",
    cancel: "Annuler",
    saving: "Enregistrement…",
    deleting: "Suppression…",
    open: "Ouvrir",
    edit: "Modifier",
    deleteMany: "Supprimer la sélection",
    select: "Sélectionner",
    // En mode sélection, ces boutons remplacent « Ajouter un lien ».
    selectAll: "Tout sélectionner",
    deselectAll: "Tout désélectionner",
    cancelSelect: "Annuler",
  },
  scope: {
    // Le badge d'une carte : un lien de la direction (public) ou un lien à soi.
    agency: "Agence",
    personal: "Personnel",
  },
  card: {
    list: "Liens utiles",
    actionsFor: "Actions pour",
    // Un lien de l'agence ne se coche que par son auteur ou un Admin.
    notSelectable:
      "Seul l'auteur d'un lien de l'agence, ou un Admin, peut le sélectionner",
  },
  // Le menu de la barre d'outils : « Tous », puis les deux types (`scope`).
  filter: {
    label: "Filtrer par type",
    all: "Tous",
  },
  search: {
    placeholder: "Rechercher un lien (titre, description)...",
    label: "Rechercher un lien",
    reset: "Effacer les filtres",
  },
  // La pastille de la barre d'outils : « 1 lien », « 9 liens ».
  count: { one: "lien", many: "liens" },
  empty: {
    title: "Aucun lien",
    description:
      "Les liens que vous ajoutez, et ceux partagés par la direction, apparaissent ici.",
    searchTitle: "Aucun résultat",
    searchDescription: "Aucun lien ne correspond à votre recherche.",
  },
  form: {
    createTitle: "Ajouter un lien",
    createDescription:
      "Une adresse web s'ouvre dans le navigateur intégré, une page de l'application directement.",
    editTitle: "Modifier le lien",
    editDescription:
      "Une adresse web s'ouvre dans le navigateur intégré, une page de l'application directement.",
    title: "Titre",
    titlePlaceholder: "Procédures de l'agence",
    description: "Description",
    descriptionPlaceholder: "Vente, location, remise des clés : les étapes",
    url: "Lien",
    urlPlaceholder: "https://docs.dynasty8.fr/procedures ou /properties",
    urlHint:
      "Adresse complète (https:// ou http://) ou page de l'application (/properties?category=…).",
    isPublic: "Public",
    isPublicHint: "Visible par toute l'équipe, en tête de la liste.",
  },
  dialog: {
    deleteTitle: "Supprimer ce lien ?",
    deleteDescription: "Le lien disparaît de la liste.",
    deletePublicDescription:
      "Le lien est public : il disparaît de la liste de toute l'équipe.",
    deleteManyTitle: "Supprimer",
    deleteManyDescription: "Les liens disparaissent de votre liste.",
    deleteManyPublicDescription:
      "Les liens de l'agence de la sélection disparaissent aussi de la liste de toute l'équipe.",
    others: "autres",
  },
  // La page du navigateur intégré (`/liens-utiles/[id]`).
  browser: {
    back: "Précédent",
    forward: "Suivant",
    reload: "Recharger",
    address: "Adresse du lien",
    newTab: "Nouvel onglet",
    newTabTip: "S'ouvre dans un nouvel onglet de votre navigateur",
    frameTitle: "Page du lien",
    backToList: "Retour aux liens utiles",
    checking: "Vérification de la page…",
    notFound: {
      title: "Lien introuvable",
      description: "Ce lien n'existe pas ou a été supprimé.",
    },
    refused: {
      title: "Ce site ne s'affiche pas ici",
      // `{host}` : le domaine du lien.
      description:
        "{host} refuse d'être affiché dans une autre application. Ouvrez-le dans un nouvel onglet de votre navigateur.",
    },
    insecure: {
      title: "Adresse non sécurisée",
      description:
        "Le navigateur intégré n'ouvre que les adresses en https://. Celle-ci commence par http:// : ouvrez-la dans un nouvel onglet, ou corrigez le lien.",
    },
    openInNewTab: "Ouvrir dans un nouvel onglet",
  },
} as const
