// Les sections de l'accueil qu'on peut activer ou désactiver. Une section désactivée ne rend rien et ne lit aucune
// donnée (cf. `SelectionSection`). Aujourd'hui un réglage du code ; il se lit par `isCatalogSectionEnabled`, qui
// passera à une lecture du back-office sans toucher aux sections. Le Hero, la navbar et le pied de page ne s'éteignent pas.
export const CATALOG_SECTIONS: Record<
  "selection" | "gallery" | "decorators",
  boolean
> = {
  selection: true,
  gallery: true,
  decorators: true,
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
  // L'état d'un bien sur sa carte (`StatusBadge`), commun à la Galerie et au catalogue complet. Écrit en casse normale :
  // le badge passe en majuscules par CSS, pour qu'un lecteur d'écran ne l'épelle pas.
  status: {
    available: "Disponible",
    unavailable: "Indisponible",
  },
  // La page `/properties`, vide pour l'instant (maquette `cD4Ck` à construire : cf. maquette/decisions/catalogue-biens.md).
  properties: {
    eyebrow: "Le catalogue",
    title: "Tous nos",
    accent: "Biens",
    description:
      "Cette page est en préparation. Retrouvez bientôt ici l'ensemble des adresses de l'agence.",
  },
  // La page `/decorators`, vide pour l'instant : là où mène « Voir les décorateurs » de la section « Les signatures ».
  decoratorsPage: {
    eyebrow: "Les signatures",
    title: "Nos",
    accent: "Décorateurs",
    description:
      "Cette page est en préparation. Retrouvez bientôt ici tous les décorateurs de l'agence.",
  },
  // « Les signatures » : les derniers décorateurs inscrits (maquette `hSAsy`).
  decorators: {
    id: "decorateurs",
    eyebrow: "Les signatures",
    // Le titre tient sur trois lignes : « Ceux qui », « habillent » (or, italique), « nos murs ».
    titleStart: "Ceux qui",
    titleAccent: "habillent",
    titleEnd: "nos murs",
    // La maquette disait « Quatre univers, quatre écritures » : la section en montre jusqu'à huit (et en base, peut-être deux), le texte ne compte plus.
    description:
      "Chacun son écriture. Choisissez le décorateur dont le style prolonge le vôtre — il prépare le bien avant votre entrée dans les lieux.",
    cta: "Voir les décorateurs",
    // Le carrousel et ses deux flèches, nommés pour les technologies d'assistance.
    carousel: "Les derniers décorateurs inscrits",
    previous: "Décorateurs précédents",
    next: "Décorateurs suivants",
    // L'état vide : aucun décorateur inscrit.
    empty: {
      title: "Nos décorateurs arrivent",
      description:
        "Les signatures de l'agence se dévoileront très bientôt. Revenez nous voir.",
    },
  },
  // La fiche d'un bien (`/properties/[id]`), vide pour l'instant (cf. maquette/decisions/fiche-bien-catalogue.md).
  property: {
    eyebrow: "Fiche détaillée",
    title: "Fiche du",
    accent: "Bien",
    description:
      "Cette page est en préparation. Retrouvez bientôt ici le détail complet de ce bien.",
    // Le nom accessible du bouton d'une carte de la Galerie : « Voir la fiche de Villa Aurore ».
    open: (name: string) => `Voir la fiche de ${name}`,
  },
  // « Explorer par Catégorie » (maquette `WMevK`).
  gallery: {
    id: "galerie",
    eyebrow: "La galerie",
    title: "Explorer par",
    accent: "Catégorie",
    // « 24 biens disponibles » ; 0 et 1 s'accordent.
    count: (available: number) =>
      available === 0
        ? "Aucun bien disponible"
        : `${available} ${available === 1 ? "bien disponible" : "biens disponibles"}`,
    seeAll: "Tout voir",
    // Le nom accessible du lien « Tout voir » : « Tout voir : Villas & Domaines ».
    seeAllLabel: (category: string) => `Tout voir : ${category}`,
    filters: {
      label: "Filtrer la galerie",
      trigger: "Filtres",
      search: "Rechercher une adresse",
      searchPlaceholder: "Rechercher une adresse...",
      type: "Type de bien",
      allTypes: "Tous les types",
      category: "Catégorie",
      allCategories: "Toutes les catégories",
      availability: "Disponibilité",
      allAvailabilities: "Toutes disponibilités",
      available: "Disponible",
      unavailable: "Indisponible",
      submit: "Valider",
    },
    // L'état vide : aucune catégorie à montrer dans la galerie.
    empty: {
      title: "La galerie se prépare",
      description:
        "Nos catégories de biens arrivent bientôt. Revenez nous voir très vite.",
    },
  },
} as const
