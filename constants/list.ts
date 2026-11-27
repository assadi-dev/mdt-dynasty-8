// Textes communs aux listes paginées du back-office (pagination, sélection multiple, erreur de
// chargement), partagés par `components/shared/pagination/` et `components/shared/selection-action-bar/`.
export const LIST = {
  pagination: {
    label: "Pagination",
    perPage: "Éléments par page",
    perPageLabel: "Nombre d'éléments par page",
    page: "Page",
    of: "sur",
    first: "Première page",
    previous: "Page précédente",
    next: "Page suivante",
    last: "Dernière page",
  },
  selection: {
    one: "sélectionné",
    many: "sélectionnés",
    clear: "Désélectionner",
    select: "Sélectionner",
    // La part de la sélection d'un tableau qui n'est pas sur la page affichée : « , dont 8 sur d'autres pages ».
    among: "dont",
    onAnotherPage: "sur une autre page",
    onOtherPages: "sur d'autres pages",
    // La raison d'un élément dont le lot n'a pas abouti, quand l'erreur n'a pas de message pour l'utilisateur.
    interrupted: "Envoi interrompu : vérifiez la liste.",
  },
  error: {
    title: "Impossible de charger les données.",
    retry: "Réessayer",
  },
  // Le tableau partagé (`components/shared/DataTable/`).
  table: {
    columns: "Colonnes",
    columnsLabel: "Choisir les colonnes affichées",
    // Le menu « Colonnes » : son titre (le compteur « 8 / 8 » le suit), ses deux actions, et ce que lit une
    // technologie d'assistance pour une colonne que le tableau ne laisse pas masquer (cadenas).
    columnsTitle: "Colonnes affichées",
    columnsReset: "Réinitialiser",
    columnsShowAll: "Tout afficher",
    columnLocked: "verrouillée",
    selectPage: "Sélectionner toute la page",
    selectRow: "Sélectionner la ligne",
    sortAsc: "trié par ordre croissant",
    sortDesc: "trié par ordre décroissant",
    sortBy: "Trier par",
    clearFilter: "Effacer",
    actions: "Actions",
    actionsFor: "Actions pour",
  },
} as const
