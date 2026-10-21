// Textes de l'interface liés aux employés, hors titre et description de page (ils viennent de
// `APP_PAGES`). Les toasts (`success` / `error`) viendront avec les actions.
export const EMPLOYEE = {
  table: {
    label: "Liste des employés",
  },
  // En-têtes des colonnes, aussi affichés dans le menu « Colonnes ».
  column: {
    employee: "Employé",
    grade: "Grade",
    iban: "IBAN",
    phone: "Téléphone",
    createdAt: "Ajouté le",
    updatedAt: "Modifié le",
  },
  search: {
    label: "Rechercher un employé",
    placeholder: "Nom, téléphone, IBAN…",
  },
  filter: {
    grade: {
      label: "Filtrer par grade",
      all: "Tous les grades",
      search: "Rechercher un grade…",
      empty: "Aucun grade trouvé.",
    },
    reset: "Effacer les filtres",
  },
  // Les actions groupées de la barre de sélection.
  button: {
    suspendMany: "Suspendre",
    deleteMany: "Supprimer",
  },
  account: {
    active: "Compte actif",
    none: "Sans compte",
  },
  noGrade: "Sans grade",
  // Une valeur absente dans une cellule (pas d'IBAN, pas de téléphone).
  noValue: "—",
  empty: {
    title: "Aucun employé",
    description: "Les employés ajoutés apparaîtront ici.",
    searchTitle: "Aucun résultat",
    searchDescription:
      "Aucun employé ne correspond à votre recherche ou à vos filtres.",
  },
} as const
