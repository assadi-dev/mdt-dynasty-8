// Les sections de l'accueil qu'on peut activer ou désactiver. Une section désactivée ne rend rien et ne lit aucune
// donnée (cf. `SelectionSection`). Aujourd'hui un réglage du code ; il se lit par `isCatalogSectionEnabled`, qui
// passera à une lecture du back-office sans toucher aux sections. Le Hero, la navbar et le pied de page ne s'éteignent pas.
export const CATALOG_SECTIONS: Record<"selection", boolean> = {
  selection: true,
}

export type CatalogSection = keyof typeof CATALOG_SECTIONS

// Textes du catalogue public (`app/(public)/`) : une clé par section. Le Hero et le pied de page gardent les
// leurs dans leurs composants (textes d'une seule occurrence, repris tels quels de la maquette) ; ceux-ci
// reviennent dans plusieurs états ou plusieurs cartes.
export const CATALOG = {
  // « Nos Biens d'Exception » (maquette `M7QSV4`).
  selection: {
    id: "selection",
    eyebrow: "Notre sélection",
    title: "Nos Biens",
    accent: "d'Exception",
    subtitle:
      "Cinq adresses ouvertes à la location ce mois-ci. Chacune visitée, vérifiée et mise en scène par l'un de nos décorateurs.",
    exclusive: "Exclusivité Dynasty 8",
    furnished: "Meublé",
    unfurnished: "Non meublé",
    chestOnRequest: "Coffre sur demande",
    // « Coffre 350 kg » : la capacité est formatée par l'appelant.
    chest: (capacity: string) => `Coffre ${capacity} kg`,
  },
} as const
