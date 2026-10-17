// Textes communs aux listes paginées du back-office (pagination, sélection multiple, erreur de
// chargement), partagés par `components/shared/pagination/` et `components/shared/selection-action-bar/`.
export const LIST = {
  pagination: {
    label: "Pagination",
    previous: "Page précédente",
    next: "Page suivante",
    page: "Page",
    of: "sur",
    range: "sur",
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
