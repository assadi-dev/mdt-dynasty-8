// Textes de la page Charges communs à ses deux onglets (marges et taxes), hors titre et description
// de page (ils viennent de `APP_PAGES`). Ceux de chaque onglet : `constants/margin.ts`,
// `constants/tax.ts`.

export const CHARGES = {
  tabs: {
    label: "Charges",
    margins: "Marges",
    taxes: "Taxes",
  },
  // L'utilisateur n'a le droit de lire ni les marges ni les taxes.
  noAccess: {
    title: "Accès restreint",
    description: "Vous n'avez pas accès aux marges ni aux taxes.",
  },
  // Le simulateur (maquette `s1MplV`) : l'effet de la ligne choisie sur un prix saisi.
  simulator: {
    title: "Simulateur",
    base: "Prix de base",
    unit: "$",
    formula: "Formule appliquée",
    // Aucune ligne à simuler (liste vide).
    empty: "Aucun élément à simuler.",
    margin: {
      subtitle: "Effet de la marge sélectionnée sur un prix",
      selected: "Marge sélectionnée",
      total: "Prix final",
      // « Réduction de 20 % »
      increase: "Augmentation de",
      decrease: "Réduction de",
    },
    tax: {
      subtitle: "Effet de la taxe sélectionnée sur un prix",
      selected: "Taxe sélectionnée",
      total: "Total avec taxe",
    },
  },
  // L'aperçu des formulaires : « Pour un bien à 400 $ ».
  preview: {
    title: "Aperçu",
    for: "Pour un bien à",
    // Le taux est vide : rien à calculer.
    empty: "Saisissez un pourcentage pour voir le résultat.",
  },
} as const
