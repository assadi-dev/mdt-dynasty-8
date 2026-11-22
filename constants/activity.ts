import type { PeriodPickerTexts } from "@/components/shared/PeriodPicker/period-picker"

// Les textes de l'onglet « Mes activités » de « Mon profil » (le journal d'audit des actions de la personne connectée).
export const ACTIVITY = {
  // Le sélecteur de période : le même composant que le tableau de bord (`PeriodPicker`), avec ses propres textes. Sans période choisie,
  // toutes les actions ; par défaut, la semaine en cours.
  period: {
    label: "Période",
    all: "Toute la période",
    since: "Depuis le",
    until: "Jusqu'au",
    presets: {
      label: "Périodes prédéfinies",
      today: "Aujourd'hui",
      last7: "7 derniers jours",
      last30: "30 derniers jours",
      thisWeek: "Cette semaine",
      thisMonth: "Ce mois-ci",
      lastMonth: "Le mois dernier",
      thisYear: "Cette année",
    },
    calendar: "Choisir les jours",
    hint: "Actions faites pendant la période",
    pick: "Choisissez le premier et le dernier jour",
    apply: "Appliquer",
  } satisfies PeriodPickerTexts,
  // Le filtre par catégorie (choix multiple) : aucun choix = toutes les catégories du profil.
  types: {
    label: "Filtrer par catégorie",
    all: "Toutes les catégories",
    search: "Rechercher une catégorie",
    empty: "Aucune catégorie trouvée.",
  },
} as const
