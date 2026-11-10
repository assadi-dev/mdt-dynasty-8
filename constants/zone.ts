// Textes de l'interface liés aux secteurs (les zones : `features/zones/`) de l'onglet « Secteurs » de la page
// Marges et taxes, hors titre et description de page (ils viennent de `APP_PAGES`). Ne pas confondre
// avec `ZONES`, les clés de requête.
export const ZONE = {
  table: {
    label: "Liste des secteurs",
  },
  // En-têtes des colonnes, aussi affichés dans le menu « Colonnes ».
  column: {
    name: "Secteur",
    margins: "Marges",
    createdAt: "Ajouté le",
  },
  // La colonne « Marges » : le nombre de marges qui ont le secteur, en lien vers l'onglet Marges filtré.
  margins: {
    none: "Aucune",
    one: "marge",
    many: "marges",
    // Nom du lien pour un lecteur d'écran : « Voir les marges du secteur Nord ».
    open: "Voir les marges du secteur",
    // Dans la confirmation de suppression : « utilisé par 2 marges ».
    usedBy: "utilisé par",
  },
  search: {
    label: "Rechercher un secteur",
    placeholder: "Nom ou description…",
  },
  filter: {
    reset: "Effacer la recherche",
  },
  form: {
    createTitle: "Ajouter un secteur",
    createDescription: "Une zone où les employés de l'agence travaillent.",
    editTitle: "Modifier le secteur",
    editDescription:
      "Le nouveau nom s'affiche partout où le secteur est utilisé.",
    name: "Nom",
    namePlaceholder: "Ex. Nord",
    description: "Description",
    descriptionPlaceholder: "Que couvre ce secteur ? (facultatif)",
  },
  success: {
    create: "Secteur ajouté.",
    update: "Secteur modifié.",
    delete: "Secteur supprimé.",
    deleteMany: "Secteurs supprimés.",
  },
  error: {
    create: "Impossible d'ajouter le secteur.",
    update: "Impossible de modifier le secteur.",
    delete: "Impossible de supprimer le secteur.",
    deleteMany: "Impossible de supprimer les secteurs.",
  },
  // Le toast d'une action multiple dont une partie seulement a réussi.
  partial: {
    deleteMany: "Certains secteurs n'ont pas pu être supprimés.",
  },
  // La confirmation de suppression, pour un secteur (action de ligne) comme pour plusieurs
  // (sélection). Un secteur supprimé disparaît aussi de la fiche des employés qui y sont affectés.
  dialog: {
    deleteTitle: "Supprimer ce secteur ?",
    deleteManyTitle: "Supprimer",
    deleteDescription:
      "Il ne sera plus proposé et disparaîtra de la fiche des employés qui y sont affectés.",
    deleteManyDescription:
      "Ils ne seront plus proposés et disparaîtront de la fiche des employés qui y sont affectés.",
    // Un secteur qu'une marge utilise ne se supprime pas : la liste de la confirmation le dit avant la demande.
    inUse: "ne sera pas supprimé tant qu'une marge l'utilise",
    others: "autres",
  },
  button: {
    create: "Ajouter un secteur",
    submitCreate: "Ajouter le secteur",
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
    title: "Aucun secteur",
    description: "Les secteurs ajoutés apparaîtront ici.",
    searchTitle: "Aucun résultat",
    searchDescription: "Aucun secteur ne correspond à votre recherche.",
  },
  // Une description absente dans une cellule.
  noValue: "—",
} as const
