import {
  GALLERY_CATEGORIES_MAX,
  GALLERY_PROPERTIES_MAX,
} from "@/features/gallery/dto/schema"

const plural = (count: number, one: string, many: string) =>
  `${count} ${count > 1 ? many : one}`

// Les textes de la page « Catalogue » du back-office, partie Galerie (maquette `Y69r3`, `R28ZY` ;
// `maquette/decisions/bo-galerie.md`). À ne pas confondre avec `GALLERY_*` de la section publique (`CATALOG.gallery`).
export const GALLERY = {
  // Étape 1 : les catégories de la galerie, dans l'ordre de l'accueil.
  categories: {
    title: "Catégories",
    step: "Étape 1",
    hint: `Ordre d'apparition sur la page d'accueil · ${GALLERY_CATEGORIES_MAX} maximum`,
    listLabel: "Catégories de la galerie",
    progress: (count: number) =>
      `${count} catégorie${count > 1 ? "s" : ""} sur ${GALLERY_CATEGORIES_MAX}`,
    counter: (count: number) => `${count} / ${GALLERY_CATEGORIES_MAX}`,
    propertyCount: (count: number) =>
      `${count} / ${GALLERY_PROPERTIES_MAX} biens`,
    moveUp: (name: string) => `Monter « ${name} »`,
    moveDown: (name: string) => `Descendre « ${name} »`,
    hide: (name: string) => `Masquer « ${name} » sur le site`,
    show: (name: string) => `Afficher « ${name} » sur le site`,
    dragHandle: (name: string) => `Glisser « ${name} » pour la déplacer`,
    add: "Ajouter une catégorie",
    remaining: (count: number) => plural(count, "restante", "restantes"),
    full: "Limite atteinte",
    tip: `Glissez une catégorie avec la poignée, ou utilisez les flèches pour la monter ou la descendre. L'œil masque la catégorie sur le site sans la supprimer. Au-delà de ${GALLERY_CATEGORIES_MAX} catégories, le bouton d'ajout est désactivé.`,
    empty: "Aucune catégorie dans la galerie.",
  },

  // Étape 2 : la catégorie choisie et ses biens.
  editor: {
    step: "Étape 2",
    context: (rank: number) => `Catégorie ${String(rank).padStart(2, "0")}`,
    visible: "Visible sur le site",
    hidden: "Masquée sur le site",
    viewOnSite: "Voir sur le site",
    removeCategory: "Retirer de la galerie",
    properties: "Biens affichés",
    counter: (count: number) => `${count} / ${GALLERY_PROPERTIES_MAX}`,
    progress: (count: number) =>
      `${count} bien${count > 1 ? "s" : ""} sur ${GALLERY_PROPERTIES_MAX}`,
    hint: "Glissez ou utilisez ‹ › pour réordonner",
    addProperties: "Ajouter des biens",
    addProperty: "Ajouter un bien",
    position: (rank: number) => `Position ${rank}`,
    slotsLabel: (name: string) => `Biens de « ${name} »`,
    offline: "Hors ligne",
    remove: (name: string) => `Retirer « ${name} » de la catégorie`,
    moveLeft: (name: string) => `Avancer « ${name} »`,
    moveRight: (name: string) => `Reculer « ${name} »`,
    dragHandle: (name: string, rank: number) =>
      `Glisser « ${name} », position ${rank}`,
    moved: (name: string, rank: number) =>
      `« ${name} » est en position ${rank}.`,
    empty: {
      title: "Aucune catégorie à modifier",
      description: "Ajoutez une catégorie pour choisir les biens à montrer.",
    },
  },

  // La barre de publication.
  publish: {
    clean: "Galerie à jour",
    cleanDetail: "Aucune modification en attente.",
    dirty: (count: number) =>
      plural(count, "modification non publiée", "modifications non publiées"),
    discard: "Annuler les modifications",
    submit: "Publier la galerie",
    pending: "Publication…",
    changes: {
      order: "Ordre des catégories",
      added: (name: string) => `« ${name} » ajoutée`,
      removed: (name: string) => `« ${name} » retirée`,
      shown: (name: string) => `« ${name} » affichée`,
      hidden: (name: string) => `« ${name} » masquée`,
      properties: (name: string) => `Biens de « ${name} »`,
    },
  },

  // Fenêtre « Ajouter des biens ».
  addProperties: {
    title: (name: string) => `Ajouter des biens à « ${name} »`,
    description:
      "Sélectionnez un ou plusieurs biens · ils seront ajoutés à la suite",
    allCategories: "Toutes catégories",
    categoryFilter: "Filtrer par catégorie de bien",
    search: "Rechercher un bien par son nom...",
    searchLabel: "Rechercher un bien",
    hidePlaced: "Masquer les biens placés ailleurs",
    total: (count: number) =>
      `${plural(count, "bien", "biens")} dans le catalogue`,
    matching: (count: number) =>
      count > 1 ? `${count} biens correspondent` : `${count} bien correspond`,
    // Sans filtre (réglage par défaut), la fenêtre ne propose que les biens en ligne de la catégorie : leur nombre, ou
    // l'état vide quand il n'y en a aucun.
    inCategory: (count: number, name: string) =>
      `${plural(count, "bien", "biens")} dans « ${name} »`,
    emptyCategory: {
      title: (name: string) => `Aucun bien dans « ${name} »`,
      description:
        "Aucun bien en ligne n'est classé dans cette catégorie de biens : classez-en un pour pouvoir l'ajouter à la galerie.",
    },
    // Avec le filtre allumé, la fenêtre s'ouvre sur les biens de la catégorie ; quand elle n'en a aucun en ligne, elle
    // propose tous les biens et le dit.
    noneInCategory: (name: string) =>
      `Aucun bien en ligne dans « ${name} » : tous les biens en ligne sont proposés.`,
    legend: {
      selected: "Nouvelle sélection",
      added: "Déjà dans cette catégorie",
      elsewhere: "Aussi dans une autre catégorie",
    },
    added: "Ajouté",
    elsewhere: (ranks: number[]) =>
      `Aussi en ${ranks.map((rank) => String(rank).padStart(2, "0")).join(", ")}`,
    cardLabel: (name: string) => `Sélectionner « ${name} »`,
    selectedCount: (count: number) =>
      count === 0
        ? "Aucun bien sélectionné"
        : plural(count, "bien sélectionné", "biens sélectionnés"),
    summary: (position: number, remaining: number) =>
      `Ajouté en position ${position} · ${plural(remaining, "place restante", "places restantes")} ensuite`,
    summaryEmpty: (remaining: number) =>
      `${plural(remaining, "place disponible", "places disponibles")} dans cette catégorie`,
    full: "Cette catégorie a déjà ses 10 biens.",
    submit: (count: number) =>
      count > 1 ? `Ajouter ${count} biens` : "Ajouter 1 bien",
    submitEmpty: "Ajouter",
    empty: {
      title: "Aucun bien à afficher",
      description: "Aucun bien en ligne ne correspond à votre recherche.",
    },
  },

  // Fenêtre « Ajouter une catégorie ».
  addCategory: {
    title: "Ajouter une catégorie",
    description: `Choisissez une catégorie de biens à montrer sur l'accueil (${GALLERY_CATEGORIES_MAX} au plus).`,
    listLabel: "Catégories de biens",
    // À droite de chaque catégorie : ses biens en ligne (ceux que la galerie peut montrer).
    propertyCount: (count: number) =>
      plural(count, "bien en ligne", "biens en ligne"),
    submit: "Ajouter à la galerie",
    empty: "Toutes les catégories de biens sont déjà dans la galerie.",
  },

  // Fenêtre de confirmation « Retirer de la galerie ».
  removeCategory: {
    title: (name: string) => `Retirer « ${name} » de la galerie ?`,
    description: (count: number) =>
      `${count > 0 ? `Ses ${plural(count, "bien", "biens")} ne seront plus montrés sur l'accueil. ` : ""}La catégorie de biens n'est pas supprimée, ni ses biens. Le changement s'applique à la publication.`,
    submit: "Retirer",
  },

  success: {
    publish: "Galerie publiée",
  },
  error: {
    publish: "Impossible de publier la galerie",
  },

  states: {
    errorTitle: "La galerie n'a pas pu être chargée.",
  },
} as const
