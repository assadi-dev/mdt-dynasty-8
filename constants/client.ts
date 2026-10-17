// Textes de l'interface liés aux clients, hors titre et description de page (ils viennent de
// `APP_PAGES`). `success` / `error` : toasts d'une action, une clé par action. L'erreur reste
// générique ; le détail d'un refus (4xx) s'ajoute en description (`userFacingMessage`).
// `partial` : le toast d'une action multiple dont une partie seulement a réussi.
export const CLIENT = {
  success: {
    create: "Client ajouté.",
    update: "Client mis à jour.",
    delete: "Client supprimé.",
    deleteMany: "Clients supprimés.",
  },
  error: {
    create: "Impossible d'ajouter le client.",
    update: "Impossible de mettre à jour le client.",
    delete: "Impossible de supprimer le client.",
    deleteMany: "Impossible de supprimer les clients.",
  },
  partial: {
    deleteMany: "Certains clients n'ont pas pu être supprimés.",
  },
  button: {
    create: "Ajouter",
    update: "Enregistrer",
    delete: "Supprimer",
    deleteMany: "Supprimer la sélection",
    select: "Sélectionner",
    cancelSelect: "Annuler",
    cancel: "Annuler",
    close: "Fermer",
    saving: "Enregistrement…",
    deleting: "Suppression…",
  },
  gender: {
    male: "Homme",
    female: "Femme",
  },
  status: {
    alive: "Actif",
    dead: "Décédé",
  },
  card: {
    list: "Liste des clients",
    noPhone: "Aucun numéro",
    contractOne: "contrat",
    contractMany: "contrats",
  },
  search: {
    placeholder: "Rechercher un client...",
    label: "Rechercher un client",
    reset: "Effacer la recherche",
  },
  empty: {
    title: "Aucun client enregistré",
    description: "Les clients que vous ajoutez apparaissent ici.",
    searchTitle: "Aucun résultat",
    searchDescription: "Aucun client ne correspond à votre recherche.",
  },
  form: {
    createTitle: "Ajouter un client",
    createDescription: "Renseignez l'identité du client.",
    editTitle: "Modifier le client",
    editDescription: "Les modifications sont visibles par toute l'agence.",
    lastName: "Nom",
    firstName: "Prénom",
    gender: "Genre",
    phone: "Téléphone (facultatif)",
    phonePlaceholder: "555-0142",
    isDead: "Personnage décédé",
    isDeadHint: "Le client reste dans l'historique de l'agence.",
  },
  dialog: {
    deleteTitle: "Supprimer ce client ?",
    deleteManyTitle: "Supprimer",
    deleteDescription:
      "Le client disparaît de la liste. Ses ventes et locations restent dans l'historique de l'agence.",
    deleteManyDescription:
      "Les clients disparaissent de la liste. Leurs ventes et locations restent dans l'historique de l'agence.",
    others: "autres",
  },
} as const
