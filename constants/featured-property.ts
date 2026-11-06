import { FEATURED_PROPERTIES_MAX } from "@/features/featured-properties/dto/schema"

// Les textes de la page « Biens d'exception » du back-office (maquette `St06k`). Ne pas confondre `FEATURED_PROPERTY`
// (textes, singulier) et `MANAGED_FEATURED_PROPERTIES` (clés de requête, pluriel).
export const FEATURED_PROPERTY = {
  picker: {
    title: "Choisir les biens",
    allCategories: "Toutes catégories",
    categoryFilter: "Filtrer par catégorie",
    allTypes: "Tous les types",
    typeFilter: "Filtrer par type",
    search: "Rechercher un bien…",
    searchLabel: "Rechercher un bien par son nom",
    count: (count: number) => `${count} bien${count > 1 ? "s" : ""}`,
    selection: "Sélection",
    counter: (count: number) => `${count}/${FEATURED_PROPERTIES_MAX}`,
    progress: (count: number) =>
      `${count} bien${count > 1 ? "s" : ""} sur ${FEATURED_PROPERTIES_MAX}`,
    gridLabel: "Biens en ligne à choisir",
    cardLabel: (name: string) => `Choisir « ${name} »`,
    withoutPhoto: "Sans photo",
    withoutPhotoHint: "Ajoutez une photo à ce bien pour le choisir.",
    empty: {
      title: "Aucun bien à afficher",
      description: "Changez les filtres ou la recherche.",
    },
  },

  preview: {
    title: "Aperçu de la section",
    hint: "Ce que le site montrera après publication",
    label: (names: string[]) =>
      names.length > 0
        ? `Aperçu de la section sur l'accueil : ${names.join(", ")}`
        : "Aperçu de la section sur l'accueil, sans bien",
    empty: "Sans bien, la section n'apparaît pas sur l'accueil.",
  },

  order: {
    title: "Ordre d'affichage",
    hint: "Glissez, ou utilisez les flèches. Le premier est la grande carte.",
    listLabel: "Ordre d'affichage des biens d'exception",
    empty: "Aucun bien choisi.",
    hero: "Grande carte",
    thumbnail: "Vignette",
    hidden: "Non affiché sur le site",
    offline: "Hors ligne",
    unavailable: "Indisponible",
    withoutPhoto: "Sans photo",
    moveUp: (name: string) => `Monter « ${name} »`,
    moveDown: (name: string) => `Descendre « ${name} »`,
    remove: (name: string) => `Retirer « ${name} » des biens d'exception`,
    dragHandle: (name: string) => `Glisser « ${name} » pour le déplacer`,
    moved: (name: string, rank: number) =>
      `« ${name} » est en position ${rank}.`,
  },

  publish: {
    submit: "Publier",
    pending: "Publication…",
    dirty: "Modifications non publiées",
    clean: "Tout est publié",
  },

  success: {
    publish: "Biens d'exception publiés",
  },
  error: {
    publish: "Impossible de publier les biens d'exception",
  },
} as const
