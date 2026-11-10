// Textes de la page Marges et taxes communs à ses trois onglets (marges, taxes et secteurs), hors titre et
// description de page (ils viennent de `APP_PAGES`). Ceux de chaque onglet : `constants/margin.ts`,
// `constants/tax.ts`, `constants/zone.ts`.

export const CHARGES = {
  tabs: {
    label: "Marges, taxes et secteurs",
    margins: "Marges",
    taxes: "Taxes",
    zones: "Secteurs",
  },
  // L'utilisateur n'a le droit de lire ni les marges, ni les taxes, ni les secteurs.
  noAccess: {
    title: "Accès restreint",
    description: "Vous n'avez pas accès aux marges, aux taxes ni aux secteurs.",
  },
  // La vue mobile (maquette `ONIoK`) : les cartes remplacent le tableau sous `sm`.
  mobile: {
    list: "Liste",
    sort: {
      label: "Trier",
      recent: "Récentes",
      oldest: "Anciennes",
      name: "Nom A–Z",
      value: "Pourcentage",
    },
    // Le bouton flottant « Ajouter une marge » / « Ajouter une taxe » reprend le texte du bouton de la
    // page ; ceci nomme le groupe d'actions pour un lecteur d'écran.
    actions: "Actions pour",
    stepperMinus: "Diminuer le pourcentage",
    stepperPlus: "Augmenter le pourcentage",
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
    // Idem pour une taxe fixe.
    emptyAmount: "Saisissez un montant pour voir le résultat.",
  },
} as const
