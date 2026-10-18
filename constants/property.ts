// Textes de l'interface liés aux biens, hors titre et description de page (ils viennent de
// `APP_PAGES`). `success` / `error` : toasts d'une action, une clé par action. L'erreur reste
// générique ; le détail d'un refus (4xx) s'ajoute en description (`userFacingMessage`).
export const PROPERTY = {
  success: {
    create: "Bien ajouté.",
    update: "Bien mis à jour.",
    delete: "Bien supprimé.",
  },
  error: {
    create: "Impossible d'ajouter le bien.",
    update: "Impossible de mettre à jour le bien.",
    delete: "Impossible de supprimer le bien.",
  },
  button: {
    create: "Ajouter un bien",
    save: "Enregistrer",
    cancel: "Annuler",
    saving: "Enregistrement…",
    delete: "Supprimer",
    deleting: "Suppression…",
    back: "Retour aux biens",
  },
  // La page « Biens » : la liste n'est pas encore dessinée dans la maquette, elle ne porte pour
  // l'instant que le lien vers l'éditeur.
  list: {
    emptyTitle: "La liste des biens arrive bientôt",
    emptyDescription:
      "En attendant, vous pouvez déjà ajouter un bien à l'agence.",
  },
  // L'éditeur de bien : la page de création (`/properties/editor`) et de modification
  // (`/properties/editor/[id]`) partagent le même formulaire.
  editor: {
    createTitle: "Nouveau bien",
    createSubtitle: "Éditeur de bien",
    createDescription: "Renseignez les informations du bien.",
    editTitle: "Modifier le bien",
    editDescription: "Les modifications sont visibles par toute l'agence.",
    notFound: {
      title: "Bien introuvable",
      description: "Ce bien n'existe pas ou a été supprimé.",
    },
  },
  form: {
    identityTitle: "Le bien",
    offerTitle: "L'annonce",
    name: "Nom du bien",
    namePlaceholder: "Villa Vinewood Hills",
    type: "Type de bien",
    typePlaceholder: "Choisir un type",
    category: "Catégorie (facultative)",
    categoryPlaceholder: "Choisir une catégorie",
    categoryNone: "Aucune",
    address: "Adresse",
    addressPlaceholder: "3677 Whispymound Drive",
    description: "Description (facultative)",
    price: "Prix ($)",
    pricePlaceholder: "250000",
    isPublished: "Bien publié",
    isPublishedHint: "Visible dans le catalogue public.",
    // Les listes de types et de catégories n'ont pas pu être chargées.
    optionsError: "Impossible de charger les types et catégories de biens.",
    optionsRetry: "Réessayer",
  },
  dialog: {
    deleteTitle: "Supprimer ce bien ?",
    deleteDescription:
      "Le bien disparaît de la liste et du catalogue. Ses ventes et locations restent dans l'historique de l'agence.",
  },
} as const
