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
