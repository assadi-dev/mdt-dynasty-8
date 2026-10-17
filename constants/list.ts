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
  },
  error: {
    title: "Impossible de charger les données.",
    retry: "Réessayer",
  },
} as const
