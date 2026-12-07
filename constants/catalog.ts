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
  // Les champs de filtre des biens, communs à la Galerie de l'accueil (menu « Filtres ») et au catalogue complet
  // (panneau de `/properties`) : `PropertyFiltersFields`.
  filters: {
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
  // La page d'une adresse qui n'existe pas (`app/not-found.tsx`).
  notFound: {
    pageTitle: "Page introuvable",
    eyebrow: "Erreur 404",
    title: "Page",
    accent: "introuvable",
    description:
      "Cette adresse ne mène à aucune page. Le lien est peut-être ancien ou incomplet.",
    home: "Retour à l'accueil",
    properties: "Voir les biens",
  },
  // La page `/properties`, le catalogue complet (maquette `cD4Ck`, cf. maquette/decisions/catalogue-biens.md).
  // **Libellés non relus sur la maquette** (MCP pencil déconnecté, §9 du plan) : l'en-tête, le tri et le compteur
  // viennent de la note de spec `lRjmI`, à vérifier nœud par nœud.
  properties: {
    eyebrow: "Le catalogue",
    title: "Tous nos",
    accent: "Biens",
    // L'en-tête : « 41 biens » (le chiffre en grand), puis « dont 28 disponibles ». Les deux suivent les filtres.
    count: {
      unit: (total: number) => (total === 1 ? "bien" : "biens"),
      available: (available: number) =>
        available === 0
          ? "aucun disponible"
          : `dont ${available} ${available === 1 ? "disponible" : "disponibles"}`,
    },
    filters: {
      label: "Filtrer le catalogue",
      // Le bouton de la barre qui ouvre le popover des listes (type, catégorie, disponibilité, tri), le nom du popover,
      // et ses deux boutons : « Appliquer » (or) pose les choix dans l'URL, « Réinitialiser » les remet à zéro.
      trigger: "Filtres",
      // « Filtres, 2 actifs » : le nom accessible du bouton quand des listes ne sont pas à leur défaut.
      triggerActive: (count: number) =>
        `Filtres, ${count} ${count === 1 ? "actif" : "actifs"}`,
      panel: "Filtres du catalogue",
      apply: "Appliquer",
      reset: "Réinitialiser",
      sort: "Trier par",
      // Les tris proposés (`CATALOG_SORTS`) : jamais par prix, le catalogue n'en montre aucun.
      sorts: {
        recent: "Plus récents",
        oldest: "Plus anciens",
        nameAsc: "Nom, de A à Z",
        nameDesc: "Nom, de Z à A",
      },
    },
    // Le titre (lu par les seules technologies d'assistance) et le nom de la grille des résultats.
    results: "Les biens du catalogue",
    // Le pied de liste (« Scroll Status » de la maquette) : où en est le défilement infini.
    status: {
      loaded: (loaded: number, total: number) =>
        `${loaded} ${loaded === 1 ? "bien affiché" : "biens affichés"} sur ${total}`,
      all: (total: number) =>
        total === 1
          ? "Le seul bien est affiché"
          : `Les ${total} biens sont affichés`,
      loading: "Chargement des biens suivants…",
      nextError: "Impossible de charger la suite.",
      retry: "Réessayer",
    },
    // Le même pied de liste quand on arrive par une page numérotée (`?page=3`) : les biens d'avant ne sont pas à
    // l'écran, il dit lesquels le sont. `first` est le rang du premier.
    statusFrom: {
      loaded: (first: number, loaded: number, total: number) =>
        `Biens ${first} à ${first + loaded - 1} sur ${total}`,
      all: (first: number, total: number) =>
        `Biens ${first} à ${total} sur ${total}`,
    },
    // Les liens vers chaque page, sous le pied de liste, et le titre d'une page numérotée.
    pages: {
      label: "Pages du catalogue",
      page: (page: number) => `Page ${page}`,
      title: (title: string, page: number) => `${title} · page ${page}`,
    },
    // Aucun résultat : le catalogue est vide, ou les filtres ne laissent rien.
    empty: {
      title: "Le catalogue se prépare",
      description:
        "Nos biens arrivent très bientôt. Revenez nous voir dans quelques jours.",
      filteredTitle: "Aucun bien ne correspond",
      filteredDescription:
        "Élargissez votre recherche ou effacez les filtres pour revoir tout le catalogue.",
      reset: "Effacer les filtres",
    },
  },
  // La page `/decorators` : tous les décorateurs, en défilement infini. **Libellés sans trame relue** (MCP pencil
  // déconnecté, cf. decisions/decorateurs.md) : à vérifier sur la maquette, ils sont ici pour être corrigés en un seul endroit.
  decoratorsPage: {
    eyebrow: "Les signatures",
    title: "Nos",
    accent: "Décorateurs",
    // L'en-tête : « 12 décorateurs » (le chiffre en grand).
    countUnit: (total: number) => (total > 1 ? "décorateurs" : "décorateur"),
    // Le panneau de recherche et de tri (capture du panneau fournie par l'utilisateur, sans la liste des styles ni
    // « Valider »).
    panel: {
      label: "Rechercher et trier les décorateurs",
      search: "Rechercher un décorateur",
      searchPlaceholder: "Rechercher un décorateur…",
      sort: "Trier les décorateurs",
      // Les tris proposés (`CATALOG_DECORATOR_SORTS`), dans l'ordre du menu ; le premier est le défaut.
      sorts: {
        alphabetical: "Ordre alphabétique",
        alphabeticalReverse: "Ordre alphabétique inversé",
        recent: "Plus récents",
        oldest: "Plus anciens",
      },
    },
    // Le titre (lu par les seules technologies d'assistance) et le nom de la grille.
    results: "Les décorateurs de l'agence",
    // Le pied de liste : où en est le défilement infini.
    status: {
      loaded: (loaded: number, total: number) =>
        `${loaded} ${loaded === 1 ? "décorateur affiché" : "décorateurs affichés"} sur ${total}`,
      all: (total: number) =>
        total === 1
          ? "Le seul décorateur est affiché"
          : `Les ${total} décorateurs sont affichés`,
      loading: "Chargement des décorateurs suivants…",
      nextError: "Impossible de charger la suite.",
      retry: "Réessayer",
    },
    // Aucun décorateur inscrit, ou aucun qui réponde à la recherche (avec « Effacer la recherche »).
    empty: {
      title: "Aucun décorateur pour l'instant",
      description:
        "Les décorateurs de l'agence seront présentés ici très bientôt. Revenez nous voir.",
      searchTitle: "Aucun décorateur ne correspond",
      searchDescription:
        "Essayez un autre nom ou un autre style, ou effacez la recherche pour revoir tous les décorateurs.",
      clearSearch: "Effacer la recherche",
    },
    // La fenêtre d'un décorateur, ouverte au clic sur sa carte : son portrait, son style, ses coordonnées et son savoir-faire.
    detail: {
      // Le bouton qui couvre la carte : « Afficher la fiche de Rose De Bellombre ».
      open: "Afficher la fiche de",
      loading: "Chargement de la fiche…",
      contact: "Coordonnées",
      phone: "Téléphone",
      email: "Email",
      copyPhone: "Copier le numéro de téléphone",
      copyEmail: "Copier l'email",
      craft: "Savoir-faire",
      experience: "Expérience",
      averageCreationTime: "Temps de création moyen",
      noValue: "Non renseigné",
      notFound: "Ce décorateur n'est plus présenté.",
      loadError: "Impossible de charger la fiche.",
      retry: "Réessayer",
      // Les toasts de copie d'un numéro ou d'un email.
      success: {
        copyPhone: "Numéro copié.",
        copyEmail: "Email copié.",
      },
      error: {
        copy: "Impossible de copier.",
      },
    },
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
  // La fiche d'un bien (`/properties/[id]`, maquette `HJoQI`, cf. maquette/decisions/fiche-bien-catalogue.md).
  // **Libellés non relus sur la maquette** (MCP pencil déconnecté) : tous à vérifier nœud par nœud, ils sont ici pour être
  // corrigés en un seul endroit. Pas de section « Caractéristiques » (exclue de la fiche).
  property: {
    // Ce que lisent les moteurs de recherche : le titre de la fiche, et la fin de sa description (le début est propre au
    // bien, cf. `properties/[id]/services/catalog-property.utils.ts`).
    seo: {
      title: (name: string) => `${name} · GTA RP Flashback WL`,
      suffix: " · Dynasty 8, serveur GTA RP Flashback WL.",
      // « Bien meublé à louer ou à vendre, coffre de 1 500 kg » : ce qui complète un texte court ou absent.
      facts: ({
        isFurnished,
        rental,
        sale,
        chestCapacity,
      }: {
        isFurnished: boolean
        rental: boolean
        sale: boolean
        chestCapacity: string | null
      }) => {
        const offer =
          rental && sale
            ? " à louer ou à vendre"
            : rental
              ? " à louer"
              : sale
                ? " à vendre"
                : ""
        const chest = chestCapacity ? `, coffre de ${chestCapacity} kg` : ""
        return `Bien ${isFurnished ? "meublé" : "non meublé"}${offer}${chest}`
      },
    },
    // Le nom accessible du bouton d'une carte de la Galerie : « Voir la fiche de Villa Aurore ».
    open: (name: string) => `Voir la fiche de ${name}`,
    // Le lien au-dessus de l'en-tête.
    back: "Retour au catalogue",
    // Le badge à côté du nom : plus explicite que celui posé sur les photos (`CATALOG.status`).
    availability: {
      available: "Disponible",
      unavailable: "Non disponible",
    },
    noAddress: "Adresse non renseignée",
    // Les prix sous la galerie : un seul, ou les deux selon le mode du bien.
    prices: {
      label: "Prix du bien",
      rental: "Prix de location",
      sale: "Prix de vente",
    },
    // La carte « Résumé du bien », à droite de la description.
    summary: {
      title: "Résumé du bien",
      availability: "Disponibilité",
      available: "Oui",
      unavailable: "Non",
      storage: "Taille de stockage",
      storageNone: "Pas de coffre",
      storageOnRequest: "Sur demande",
      // « 350 kg » : la capacité est formatée par l'appelant.
      storageCapacity: (capacity: string) => `${capacity} kg`,
    },
    // La galerie : la photo principale, le rail de vignettes et la visionneuse plein écran.
    gallery: {
      label: "Photos du bien",
      thumbnails: "Choisir une photo",
      // Le bouton de la photo principale : « Agrandir la photo 2 sur 7 ».
      open: (position: number, total: number) =>
        `Agrandir la photo ${position} sur ${total}`,
      // Une vignette : « Afficher la photo 3 sur 7 ».
      show: (position: number, total: number) =>
        `Afficher la photo ${position} sur ${total}`,
      // La 5ᵉ vignette quand le bien a plus de 5 photos : « +3 » à l'écran, « Voir les 7 photos » pour les technologies
      // d'assistance (elle ouvre la visionneuse).
      more: (hidden: number) => `+${hidden}`,
      moreLabel: (total: number) => `Voir les ${total} photos`,
    },
    // Les sections sous la galerie : eyebrow, puis titre en deux tons (comme les sections de l'accueil).
    description: {
      eyebrow: "Description",
      title: "À propos",
      accent: "du bien",
    },
    location: {
      eyebrow: "Localisation",
      title: "Le",
      accent: "quartier",
      // Le nom accessible de la carte figée (une image pour un lecteur d'écran).
      map: "Emplacement du bien sur la carte de Los Santos",
    },
    similar: {
      eyebrow: "À découvrir aussi",
      title: "Biens",
      accent: "similaires",
      // Les flèches du carousel mobile (icônes seules : ces textes sont leur nom accessible).
      previous: "Bien précédent",
      next: "Bien suivant",
    },
    // La page « introuvable » : un id inconnu ou mal formé, un bien supprimé, hors ligne ou sans photo. Le même texte
    // pour tous ces cas : rien ne laisse deviner que le bien existe hors du catalogue.
    notFound: {
      eyebrow: "Fiche introuvable",
      title: "Bien",
      accent: "introuvable",
      description:
        "Ce bien n'existe pas ou n'est pas proposé au catalogue. Découvrez les autres biens de l'agence.",
      back: "Retour au catalogue",
    },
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
    // Le menu « Filtres » ; ses champs sont ceux de `CATALOG.filters`.
    filters: {
      label: "Filtrer la galerie",
      trigger: "Filtres",
    },
    // L'état vide : aucune catégorie à montrer dans la galerie.
    empty: {
      title: "La galerie se prépare",
      description:
        "Nos catégories de biens arrivent bientôt. Revenez nous voir très vite.",
    },
  },
} as const
