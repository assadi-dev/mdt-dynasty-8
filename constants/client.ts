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
    // Déclaration de décès : le décès posé, ou retiré (le switch de la fenêtre sur « NON »).
    declareDeath: "Décès déclaré.",
    declareAlive: "Décès retiré.",
  },
  error: {
    create: "Impossible d'ajouter le client.",
    update: "Impossible de mettre à jour le client.",
    delete: "Impossible de supprimer le client.",
    deleteMany: "Impossible de supprimer les clients.",
    declareDeath: "Impossible d'enregistrer le décès.",
  },
  partial: {
    deleteMany: "Certains clients n'ont pas pu être supprimés.",
    declareDeath: "Certains clients n'ont pas pu être modifiés.",
  },
  button: {
    create: "Ajouter",
    // L'action « Décès » de la barre de sélection, et le bouton de sa fenêtre.
    declareDeath: "Décès",
    confirm: "Confirmer",
    update: "Enregistrer",
    delete: "Supprimer",
    deleteMany: "Supprimer la sélection",
    select: "Sélectionner",
    // En mode sélection, ces boutons remplacent « Ajouter ».
    selectAll: "Tout sélectionner",
    deselectAll: "Tout désélectionner",
    cancelSelect: "Annuler",
    cancel: "Annuler",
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
    documentOne: "document",
    documentMany: "documents",
  },
  // Le menu de la barre d'outils : « Tous », puis les deux états (`status`).
  filter: {
    label: "Filtrer par état",
    all: "Tous",
  },
  search: {
    placeholder: "Rechercher un client...",
    label: "Rechercher un client",
    reset: "Effacer les filtres",
  },
  empty: {
    title: "Aucun client enregistré",
    description: "Les clients que vous ajoutez apparaissent ici.",
    searchTitle: "Aucun résultat",
    searchDescription:
      "Aucun client ne correspond à votre recherche ou à ce filtre.",
  },
  // La fiche d'un client (vue bento) : carte profil, onglets, introuvable.
  detail: {
    subtitle: "Fiche client",
    profile: {
      label: "Profil du client",
      lastName: "Nom",
      firstName: "Prénom",
      phone: "Téléphone",
    },
    edit: "Modifier",
    remove: "Supprimer",
    back: "Retour aux clients",
    notFound: {
      title: "Client introuvable",
      description: "Ce client n'existe pas ou a été supprimé.",
    },
    // Indexés par la vue de l'URL (`?view=`).
    tabs: {
      label: "Contrats et documents du client",
      contracts: "Contrats",
      documents: "Documents",
    },
    // La vue Documents : pas de feature de stockage pour l'instant.
    files: {
      addFile: "Ajouter un fichier",
      title: "Aucun document",
      description: "Les documents de ce client apparaîtront ici.",
    },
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
    deathTitle: "Déclaration de décès",
    deathSwitch: "État du décès",
    deathYes: "OUI",
    deathNo: "NON",
    selectedOne: "client sélectionné",
    selectedMany: "clients sélectionnés",
  },
} as const
