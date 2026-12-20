// Textes de l'interface liés aux décorateurs, hors titre et description de page (ils viennent de
// `APP_PAGES`).
export const DECORATOR = {
  table: {
    label: "Liste des décorateurs",
  },
  // En-têtes des colonnes, aussi affichés dans le menu « Colonnes ».
  column: {
    decorator: "Décorateur",
    works: "Réalisations",
    phone: "Téléphone",
    experience: "Expérience",
    decorationType: "Type de décoration",
    averageCreationTime: "Temps de création",
    createdAt: "Ajouté le",
    updatedAt: "Modifié le",
  },
  search: {
    label: "Rechercher un décorateur",
    placeholder: "Nom, téléphone, email…",
  },
  filter: {
    reset: "Effacer la recherche",
  },
  // La fenêtre d'ajout et de modification (maquette `decorateurs-formulaire.html`) : trois étapes, repérées par
  // des pastilles sans libellé.
  form: {
    createTitle: "Ajouter un décorateur",
    createDescription:
      "Sa fiche apparaît dans la liste des décorateurs dès sa création.",
    editTitle: "Modifier la fiche",
    steps: {
      label: "Étapes du formulaire",
      names: [
        "Identité et contact",
        "Profil de décoration",
        "Photo",
        "Réalisations",
      ],
    },
    // La 4ᵉ étape, pour qui a le droit de modifier les réalisations.
    works: {
      title: "Réalisations",
      optional: "Facultatives",
      hint: "La première image devient l'affiche de la fiche.",
    },
    lastName: "Nom",
    firstName: "Prénom",
    phone: "N° Téléphone",
    phonePlaceholder: "0000",
    email: "Email",
    // À droite du libellé : l'email, comme la photo, peut rester vide.
    optional: "facultatif",
    emailPlaceholder: "prenom.nom@mail.fb",
    experience: "Expérience",
    experiencePlaceholder: "Amateur",
    averageCreationTime: "Temps de création moyen",
    averageCreationTimePlaceholder: "Quelques heures / Jours",
    decorationType: "Type de décoration",
    decorationTypeHint:
      "Styles, types de biens ou d'événements : ce qui aide à choisir le bon décorateur.",
    decorationTypePlaceholder: "Appartements de luxe, style contemporain…",
    photo: {
      title: "Photo",
      optional: "Facultative",
      // Sans photo choisie (création) : le cadre d'initiales.
      emptyTitle: "Pas de photo pour l'instant",
      emptyDescription:
        "Les initiales s'affichent à la place. La photo pourra être ajoutée plus tard depuis la fiche.",
      // La photo actuelle (modification).
      current: "Photo actuelle",
      removed: "La photo sera retirée à l'enregistrement.",
      restore: "Conserver la photo",
      readOnly: "Vous n'avez pas le droit de changer la photo.",
    },
  },
  // La fenêtre « Changer la photo », depuis le panneau ou le menu d'une ligne.
  photoModal: {
    title: "Changer la photo",
    description: "Portrait 3:4 : la photo est recadrée avant l'envoi.",
    submit: "Enregistrer la photo",
    saving: "Enregistrement…",
  },
  // Les réalisations : le bouton de la colonne et la fiche « affiche de film » qu'il ouvre.
  works: {
    // « Voir les 9 réalisations de Rose De Bellombre »
    open: (count: number, name: string) =>
      count === 0
        ? `Voir les réalisations de ${name} (aucune pour l'instant)`
        : count === 1
          ? `Voir la réalisation de ${name}`
          : `Voir les ${count} réalisations de ${name}`,
    eyebrow: "Décorateur d'intérieur",
    title: "Réalisations",
    photoAlt: (name: string) => `Photo de ${name}`,
    tile: (index: number, total: number) =>
      `Voir la réalisation ${index} sur ${total}`,
    loading: "Chargement des réalisations…",
    empty: {
      title: "Aucune réalisation pour l'instant",
      description: "Les images de ses décorations apparaîtront ici.",
    },
    error: "Impossible de charger les réalisations.",
    retry: "Réessayer",
    // Le bouton de la colonne d'un décorateur sans image, pour qui peut en ajouter.
    add: (name: string) => `Ajouter des réalisations à ${name}`,
    // L'état vide de la fiche, pour qui peut en ajouter.
    addFirst: {
      description:
        "Ajoutez des images de ses décorations : la première devient l'affiche de la fiche.",
      button: "Ajouter des réalisations",
    },
    // « Gérer les images », dans la même fenêtre que la fiche.
    manage: {
      open: "Gérer les images",
      title: "Gérer les réalisations",
      back: "Revenir à la fiche",
      notSent: "Des images n'ont pas pu être envoyées.",
      // Les textes de `PhotoUploader` ; les nombres viennent des règles de la feature.
      photos: {
        dropTitle: "Glissez vos images ou cliquez pour parcourir",
        dropPaste: "Vous pouvez aussi les coller dans la zone",
        dropFull: (max: number) => `Maximum de ${max} images atteint`,
        dropFormats: (size: string) =>
          `JPG · PNG · WebP · AVIF · ${size} maximum par image`,
        title: "Images des réalisations",
        count: (count: number, max: number) =>
          `${count} sur ${max} image${max > 1 ? "s" : ""}`,
        reorderHint: "· glissez pour réordonner, la 1ʳᵉ sert d'affiche",
        previousPage: "Images précédentes",
        nextPage: "Images suivantes",
        cover: "Affiche",
        remove: (name: string) => `Retirer l'image ${name}`,
        photo: (name: string, position: number, total: number) =>
          `Image ${position} sur ${total} : ${name}. Flèches gauche et droite pour la déplacer.`,
        moved: (name: string, position: number, total: number) =>
          `${name} déplacée en position ${position} sur ${total}`,
        rejected: {
          type: (name: string) =>
            `${name} : format refusé, seuls JPG, PNG, WebP et AVIF passent.`,
          size: (name: string, max: string) => `${name} : dépasse ${max}.`,
          count: (name: string, max: number) =>
            `${name} : le maximum de ${max} images est atteint.`,
          duplicate: (name: string) => `${name} : déjà ajoutée.`,
          other: (name: string) => `${name} : fichier refusé.`,
        },
        rejectedMore: (count: number) =>
          `… et ${count} autre${count > 1 ? "s" : ""} fichier${count > 1 ? "s" : ""} refusé${count > 1 ? "s" : ""}.`,
      },
    },
  },
  // Sous le nom, dans la cellule « Décorateur » : l'email, ou rien.
  noEmail: "Sans email",
  // Le panneau de détail (maquette `decorateurs.html`), ouvert par l'avatar et le nom d'une ligne.
  detail: {
    // « Afficher la fiche de Rose De Bellombre »
    open: "Afficher la fiche de",
    // « Fiche de Rose De Bellombre »
    panelLabel: "Fiche de",
    loading: "Chargement de la fiche…",
    close: "Fermer la fiche",
    // « Depuis le 28 oct. 2026 »
    since: "Depuis le",
    contact: "Coordonnées",
    phone: "Téléphone",
    email: "Email",
    copyPhone: "Copier le numéro de téléphone",
    copyEmail: "Copier l'email",
    decoration: "Décoration",
    experience: "Expérience",
    averageCreationTime: "Temps de création moyen",
    decorationType: "Type de décoration",
    notFound: "Décorateur introuvable.",
    error: "Impossible de charger la fiche.",
    retry: "Réessayer",
    // Le pied du panneau.
    // La pastille posée sur le portrait.
    changePhoto: "Changer la photo",
  },
  success: {
    create: "Décorateur ajouté.",
    update: "Fiche modifiée.",
    updatePhoto: "Photo enregistrée.",
    updateWorks: "Réalisations enregistrées.",
    delete: "Décorateur supprimé.",
    deleteMany: "Décorateurs supprimés.",
    copyPhone: "Numéro copié.",
    copyEmail: "Email copié.",
  },
  error: {
    create: "Impossible d'ajouter le décorateur.",
    update: "Impossible de modifier la fiche.",
    updatePhoto: "Impossible d'enregistrer la photo.",
    updateWorks: "Impossible d'enregistrer les réalisations.",
    delete: "Impossible de supprimer le décorateur.",
    deleteMany: "Impossible de supprimer les décorateurs.",
    copy: "Impossible de copier.",
  },
  // Le toast d'une action multiple dont une partie seulement a réussi.
  partial: {
    create:
      "Décorateur ajouté, mais pas ses réalisations. Ajoutez-les depuis le menu de sa ligne.",
    deleteMany: "Certains décorateurs n'ont pas pu être supprimés.",
  },
  // La confirmation de suppression, pour un décorateur (menu de ligne, panneau) comme pour plusieurs
  // (sélection).
  dialog: {
    deleteTitle: "Supprimer ce décorateur ?",
    deleteManyTitle: "Supprimer",
    deleteDescription:
      "Sa fiche et sa photo sont retirées de la liste et du catalogue.",
    deleteManyDescription:
      "Leurs fiches et leurs photos sont retirées de la liste et du catalogue.",
    others: "autres",
    // L'avertissement quand la suppression efface des réalisations.
    worksErased: (count: number) =>
      count === 1
        ? "Sa réalisation est effacée définitivement du stockage. Elle ne pourra pas être restaurée."
        : `Ses ${count} réalisations sont effacées définitivement du stockage. Elles ne pourront pas être restaurées.`,
    manyWorksErased: (count: number) =>
      count === 1
        ? "Une réalisation est effacée définitivement du stockage. Elle ne pourra pas être restaurée."
        : `Leurs ${count} réalisations sont effacées définitivement du stockage. Elles ne pourront pas être restaurées.`,
  },
  button: {
    create: "Ajouter un décorateur",
    submitCreate: "Ajouter le décorateur",
    submitUpdate: "Enregistrer",
    next: "Suivant",
    back: "Retour",
    saving: "Enregistrement…",
    // La confirmation de suppression.
    delete: "Supprimer",
    deleting: "Suppression…",
    // L'action groupée de la barre de sélection.
    deleteMany: "Supprimer",
  },
  // Le menu « ⋮ » d'une ligne, dans l'ordre d'affichage (la suppression en dernier).
  rowAction: {
    addWorks: "Ajouter des réalisations",
    changePhoto: "Changer la photo",
    edit: "Modifier",
    delete: "Supprimer",
  },
  // Une valeur absente (pas de téléphone, pas d'expérience…).
  noValue: "—",
  empty: {
    title: "Aucun décorateur",
    description: "Les décorateurs ajoutés apparaîtront ici.",
    searchTitle: "Aucun résultat",
    searchDescription: "Aucun décorateur ne correspond à votre recherche.",
  },
} as const
