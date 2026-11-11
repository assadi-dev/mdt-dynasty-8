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
    zone: "Secteur",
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
      label: "Sens",
      all: "Tous les sens",
      increase: "Augmentations",
      decrease: "Réductions",
    },
    // Le menu « Secteur » : « Tous les secteurs », « Sans secteur », puis chaque secteur.
    zone: {
      label: "Secteur",
      all: "Tous les secteurs",
      none: "Sans secteur",
    },
    // « Effacer les filtres » : l'état vide d'une liste filtrée.
    reset: "Effacer les filtres",
    // Le bouton « Filtres » et son panneau (calqué sur celui des locations et ventes) : le secteur et le sens
    // se règlent ensemble, « Appliquer » les envoie, « Réinitialiser » vide le brouillon.
    button: "Filtres",
    title: "Filtres",
    close: "Fermer les filtres",
    // Lu par les technologies d'assistance après « Filtres » : la pastille du bouton n'est que visuelle.
    active: (count: number) =>
      count === 1 ? ", 1 filtre actif" : `, ${count} filtres actifs`,
    clear: "Réinitialiser",
    apply: "Appliquer",
  },
  // Une marge sans secteur dans une cellule.
  noZone: "—",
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
    // Le secteur pour lequel la marge est définie, facultatif.
    zone: "Secteur",
    zonePlaceholder: "Choisir un secteur",
    zoneEmpty: "Aucun secteur",
    zoneLoading: "Chargement des secteurs…",
    zoneLoadError: "Impossible de charger les secteurs.",
  },
  success: {
    create: "Marge ajoutée.",
    update: "Marge modifiée.",
    delete: "Marge supprimée.",
    deleteMany: "Marges supprimées.",
    assignZone: "Secteur affecté.",
    assignZoneMany: "Secteur affecté aux marges.",
    removeZone: "Secteur retiré.",
    removeZoneMany: "Secteur retiré des marges.",
  },
  error: {
    create: "Impossible d'ajouter la marge.",
    update: "Impossible de modifier la marge.",
    delete: "Impossible de supprimer la marge.",
    deleteMany: "Impossible de supprimer les marges.",
    assignZone: "Impossible d'affecter le secteur.",
    assignZoneMany: "Impossible d'affecter le secteur aux marges.",
  },
  // Le toast d'une action multiple dont une partie seulement a réussi.
  partial: {
    deleteMany: "Certaines marges n'ont pas pu être supprimées.",
    assignZoneMany: "Le secteur n'a pas pu être affecté à certaines marges.",
  },
  // La fenêtre « Affecter à un secteur », pour une marge (action de ligne) comme pour plusieurs (sélection) :
  // un menu des secteurs, plus « Aucun secteur » pour en détacher les marges.
  assignZone: {
    title: "Affecter à un secteur",
    // « Affecter 3 marges à un secteur »
    manyTitle: (count: number) => `Affecter ${count} marges à un secteur`,
    description:
      "Les locations et ventes de cette marge sont rattachées à ce secteur.",
    manyDescription:
      "Les locations et ventes de ces marges sont rattachées à ce secteur.",
    // Le libellé du menu, et son invite tant qu'aucun secteur n'est choisi.
    label: "Secteur",
    placeholder: "Choisir un secteur",
    // Le choix qui détache la marge de son secteur, et ce que cela fait (écrit sous le menu une fois choisi).
    none: "Aucun secteur",
    noneHint: "Le secteur sera retiré.",
    // Le choix que la marge a déjà : il ne se choisit pas, il ne changerait rien.
    current: "Actuel",
    loading: "Chargement des secteurs…",
    loadError: "Impossible de charger les secteurs.",
    empty: "Aucun secteur n'existe encore. Ajoutez-en dans l'onglet Secteurs.",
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
    assignZone: "Affecter à un secteur",
    // Le bouton de confirmation de la fenêtre « Affecter à un secteur ».
    confirmAssignZone: "Affecter",
    confirmRemoveZone: "Retirer le secteur",
    assigning: "Affectation…",
  },
  // Le menu « ⋮ » d'une ligne, dans l'ordre d'affichage (les actions propres à la marge d'abord, la
  // suppression en dernier).
  rowAction: {
    assignZone: "Affecter à un secteur",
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
