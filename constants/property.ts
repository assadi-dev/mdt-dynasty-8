// L'image de secours d'un bien : montrée à la place de sa photo quand il n'en a pas, ou quand elle ne se charge
// pas (adresse signée expirée, fichier retiré). Une illustration aux couleurs de l'app, dans `public/images/`.
export const PROPERTY_FALLBACK_IMAGE = "/images/property-fallback.webp"

// Textes de l'interface liés aux biens, hors titre et description de page (ils viennent de
// `APP_PAGES`). `success` / `error` : toasts d'une action, une clé par action. L'erreur reste
// générique ; le détail d'un refus (4xx) s'ajoute en description (`userFacingMessage`).
export const PROPERTY = {
  success: {
    create: "Bien ajouté.",
    update: "Bien mis à jour.",
    delete: "Bien supprimé.",
    deleteMany: "Biens supprimés.",
    // Le toast d'une action groupée (« Rendre visible »…) vient de `bulk.success` : ce texte n'est qu'un repli.
    updateMany: "Biens modifiés.",
  },
  error: {
    create: "Impossible d'ajouter le bien.",
    update: "Impossible de mettre à jour le bien.",
    delete: "Impossible de supprimer le bien.",
    deleteMany: "Impossible de supprimer les biens.",
    updateMany: "Impossible de modifier les biens.",
  },
  // Le toast de « Enregistrer » (en modification) quand le formulaire est incomplet : on revient à l'étape en erreur.
  saveBlocked: {
    title: "Enregistrement impossible.",
    description: "Complétez les champs signalés, puis réessayez.",
  },
  // Le toast d'une action multiple dont une partie seulement a réussi.
  partial: {
    deleteMany: "Certains biens n'ont pas pu être supprimés.",
    updateMany: "Certains biens n'ont pas pu être modifiés.",
  },
  // La fenêtre qui reste ouverte, sans pouvoir être fermée, pendant l'enregistrement d'un bien qui a des
  // photos à envoyer : elles partent d'abord, puis le bien est créé (`description`) ou modifié
  // (`descriptionUpdate`).
  saving: {
    title: "Enregistrement du bien",
    description:
      "Les photos sont envoyées, puis le bien est créé. Ne fermez pas cette page.",
    descriptionUpdate:
      "Les nouvelles photos sont envoyées, puis le bien est mis à jour. Ne fermez pas cette page.",
    status: "Envoi en cours…",
  },
  // L'envoi des photos au clic sur « Publier le bien ».
  photosUpload: {
    // Le titre du toast quand les photos n'ont pas toutes pu être envoyées : le bien n'est pas créé.
    title: "Impossible d'envoyer les photos.",
    failed: (count: number, total: number) =>
      count === 1
        ? `1 photo sur ${total} n'a pas pu être envoyée.`
        : `${count} photos sur ${total} n'ont pas pu être envoyées.`,
    // Aucune raison lisible (panne du serveur, réseau) : le détail technique ne s'affiche jamais.
    unknown: "Réessayez dans un instant.",
    unreadable: "La photo n'a pas pu être lue.",
  },
  button: {
    // Le texte du bouton de la barre d'outils (maquette « Ajouter »), et son nom pour les technologies
    // d'assistance, qui contient le texte affiché.
    create: "Ajouter",
    createLabel: "Ajouter un bien",
    delete: "Supprimer",
    // L'action « Supprimer » de la barre de sélection.
    deleteMany: "Supprimer",
    deleting: "Suppression…",
    back: "Retour aux biens",
    previous: "Précédent",
    next: "Continuer",
    // Dernière étape : créer le bien (« Publier ») ou enregistrer la modification.
    publish: "Publier le bien",
    save: "Enregistrer",
    saving: "Enregistrement…",
  },
  // La page « Biens » (maquette `ohrcM`) : la liste vide, puis une recherche ou des filtres sans résultat.
  list: {
    emptyTitle: "Aucun bien pour l'instant",
    emptyDescription:
      "Ajoutez le premier bien de l'agence : il apparaîtra ici.",
    searchTitle: "Aucun bien ne correspond",
    searchDescription:
      "Modifiez la recherche ou les filtres pour élargir les résultats.",
    resetFilters: "Effacer la recherche et les filtres",
  },
  // Le tableau de la page : son nom (technologies d'assistance) et sa recherche.
  table: { label: "Liste des biens" },
  // La page « Biens disponibles » : la gestion de la disponibilité, la même liste que les Biens.
  available: {
    tableLabel: "Disponibilité des biens",
    cardListLabel: "Disponibilité des biens",
    emptyTitle: "Aucun bien pour l'instant",
    emptyDescription:
      "Les biens de l'agence apparaissent ici, avec leur disponibilité.",
  },
  search: {
    label: "Rechercher un bien",
    placeholder: "Rechercher un bien, une adresse…",
  },
  // Le sélecteur de vue de la barre d'outils : tableau (par défaut) ou cartes (`?vue=cartes`).
  view: {
    label: "Affichage",
    table: "Vue tableau",
    cards: "Vue cartes",
  },
  // La vue cartes (maquette `dx49z`) : une carte par bien, quatre par ligne, la page suivante se charge en arrivant
  // en bas. `status` : la pastille de la photo (un seul état, par priorité : hors ligne, puis indisponible, puis en
  // ligne).
  card: {
    list: "Liste des biens",
    status: {
      online: "En ligne",
      unavailable: "Indisponible",
      offline: "Hors ligne",
    },
    rentalPrice: "Loyer",
    salePrice: "Prix de vente",
    // « 12 sur 41 biens chargés » tant qu'il en reste ; « 41 biens » quand tout est là.
    loaded: (loaded: number, total: number) =>
      `${loaded} sur ${total} biens chargés`,
    all: (total: number) => (total === 1 ? "1 bien" : `${total} biens`),
  },
  // Le panneau « Filtres » (maquette `R5PJu`) : une liste par filtre de l'API, « Réinitialiser » vide
  // les cinq listes, « Appliquer » les envoie.
  filter: {
    button: "Filtres",
    // Lu après « Filtres » par les technologies d'assistance, quand des filtres s'appliquent : la pastille
    // du bouton n'est que visuelle.
    active: (count: number) =>
      count === 1 ? ", 1 filtre actif" : `, ${count} filtres actifs`,
    title: "Filtres",
    close: "Fermer les filtres",
    reset: "Réinitialiser",
    apply: "Appliquer",
    type: { label: "Type", all: "Tous les types" },
    category: { label: "Catégorie", all: "Toutes les catégories" },
    commercialMode: {
      label: "Mode de commercialisation",
      all: "Tous les modes",
    },
    availability: {
      label: "Disponibilité",
      all: "Tous les biens",
      available: "Disponibles",
      unavailable: "Indisponibles",
    },
    online: {
      label: "Mise en ligne",
      all: "Tous les biens",
      online: "En ligne",
      offline: "Hors ligne",
    },
  },
  // Les colonnes du tableau (menu « Colonnes » et en-têtes).
  column: {
    property: "Bien",
    address: "Adresse",
    type: "Type",
    category: "Catégorie",
    rentalPrice: "Loyer",
    salePrice: "Prix de vente",
    available: "Disponible",
    online: "En ligne",
  },
  // Une cellule sans valeur : pas de catégorie, un prix que le mode de commercialisation ne comprend pas.
  noValue: "—",
  yes: "Oui",
  no: "Non",
  // Les actions groupées de la barre de sélection, avant « Supprimer » : chacune ne s'affiche que si elle change
  // quelque chose parmi les biens cochés (« Rendre disponible » s'il y en a un d'indisponible…). `success` est le
  // toast quand tout est passé ; un bien refusé (sans photo, pour « Rendre visible ») donne l'avertissement
  // `partial.updateMany` avec sa raison.
  bulk: {
    makeAvailable: "Rendre disponible",
    makeUnavailable: "Rendre indisponible",
    makeOnline: "Rendre visible",
    makeOffline: "Masquer",
    success: {
      available: "Biens marqués disponibles.",
      unavailable: "Biens marqués indisponibles.",
      online: "Biens mis en ligne.",
      offline: "Biens retirés du catalogue.",
    },
  },
  // Le menu « ⋮ » d'une ligne (« Modifier », puis « Supprimer » en dernier).
  rowAction: { edit: "Modifier", delete: "Supprimer" },
  // Les interrupteurs « Disponible » et « En ligne » (tableau et cartes, maquette `ohrcM`) : une bulle au
  // survol dit l'état (`state`) puis l'action (`action`, absente sans le droit de modifier). `success` est
  // le toast une fois la valeur posée ; un refus (409 : pas de photo pour mettre en ligne) s'écrit avec sa
  // raison, et l'interrupteur revient à sa valeur.
  toggle: {
    available: {
      label: "Disponible",
      on: {
        title: "Disponible",
        state: "Il peut être loué ou vendu.",
        action: "Cliquer pour le marquer indisponible.",
        success: "Bien marqué disponible.",
      },
      off: {
        title: "Indisponible",
        state: "Réservé ou loué.",
        action: "Cliquer pour le rendre disponible.",
        success: "Bien marqué indisponible.",
      },
    },
    online: {
      label: "En ligne",
      on: {
        title: "En ligne",
        state: "Visible dans le catalogue public.",
        action: "Cliquer pour le retirer.",
        success: "Bien mis en ligne.",
      },
      off: {
        title: "Hors ligne",
        state: "Invisible dans le catalogue public.",
        action: "Cliquer pour le mettre en ligne.",
        success: "Bien retiré du catalogue.",
      },
    },
  },
  // L'éditeur de bien : la page de création (`/properties/editor`) et de modification
  // (`/properties/editor/[id]`) partagent les quatre mêmes étapes.
  editor: {
    createTitle: "Ajouter un bien immobilier",
    editTitle: "Modifier un bien immobilier",
    // « Étape 1 sur 4 — Le bien » : le sous-titre de la topbar.
    stepOf: "Étape",
    stepOfTotal: "sur",
    stepsLabel: "Étapes de l'éditeur de bien",
    notFound: {
      title: "Bien introuvable",
      description: "Ce bien n'existe pas ou a été supprimé.",
    },
  },
  // Les quatre étapes : leur nom (stepper, sous-titre), la ligne qui les résume dans « Avant
  // publication », et le rappel de règle de la barre d'action.
  steps: {
    property: {
      label: "Le bien",
      checklist: "Nom, catégorie et accroche",
      hint: "Les champs marqués d'un astérisque sont nécessaires pour publier.",
    },
    location: {
      label: "Adresse et localisation",
      // Facultative : rien n'y est exigé, la ligne est donc faite dès l'ouverture du formulaire.
      checklist: "Adresse et localisation (facultatif)",
      hint: "Saisissez les coordonnées, ou placez le repère depuis la carte.",
    },
    commercial: {
      label: "Commercialisation",
      checklist: "Prix de commercialisation",
      hint: "Les champs marqués d'un astérisque sont nécessaires pour publier.",
    },
    photos: {
      label: "Photos",
      checklist: "Au moins une photo",
      // Pas de rappel de règle sur cette étape (supprimé à la demande, le 05/11/2026) : l'erreur du champ photos le dit.
      hint: "",
    },
  },
  // L'aperçu de la fiche (colonne de droite, la même à chaque étape) et sa liste « Avant publication ».
  preview: {
    title: "Aperçu de la fiche",
    context: "Catalogue",
    emptyCover: "Photo de couverture — étape 4",
    cover: "Couverture",
    unnamed: "Nom du bien",
    furnished: "Meublé",
    available: "Disponible",
    checklistTitle: "Avant publication",
    stepTag: "Étape",
  },
  // L'étape 4, « Photos » (maquette `ldTRd`) : la zone de dépôt, la galerie et les refus d'un fichier.
  // `PhotoUploader` n'écrit aucun texte : ce sont ces libellés qu'on lui passe. Les nombres (poids,
  // plafond) viennent des règles de la feature `property-photos`.
  photos: {
    dropTitle: "Cliquez ou glissez vos photos ici",
    dropPaste: "Vous pouvez aussi coller vos photos dans la zone",
    dropFull: (max: number) => `Maximum de ${max} photos atteint`,
    // « JPG · PNG · WebP · 800 Ko maximum par photo » : le poids vient de la règle.
    dropFormats: (size: string) =>
      `JPG · PNG · WebP · ${size} maximum par photo`,
    title: "Photos du bien",
    count: (count: number) => `${count} photo${count > 1 ? "s" : ""}`,
    reorderHint: "· glissez pour réordonner",
    previousPage: "Photos précédentes",
    nextPage: "Photos suivantes",
    cover: "Couverture",
    remove: (name: string) => `Retirer la photo ${name}`,
    photo: (name: string, position: number, total: number) =>
      `Photo ${position} sur ${total} : ${name}. Flèches gauche et droite pour la déplacer.`,
    moved: (name: string, position: number, total: number) =>
      `${name} déplacée en position ${position} sur ${total}`,
    // Pourquoi un fichier est refusé. `size` et `count` reçoivent la règle (« 800 Ko », 30).
    rejected: {
      type: (name: string) =>
        `${name} : format refusé, seuls JPG, PNG et WebP passent.`,
      size: (name: string, max: string) => `${name} : dépasse ${max}.`,
      count: (name: string, max: number) =>
        `${name} : le maximum de ${max} photos est atteint.`,
      duplicate: (name: string) => `${name} : déjà ajoutée.`,
      other: (name: string) => `${name} : fichier refusé.`,
    },
    rejectedMore: (count: number) =>
      `… et ${count} autre${count > 1 ? "s" : ""} fichier${count > 1 ? "s" : ""} refusé${count > 1 ? "s" : ""}.`,
  },
  // Les champs du formulaire, étape par étape (maquette « BO Ajouter un bien V4 »).
  form: {
    // Étape 1 — Le bien.
    identityTitle: "Identité",
    featuresTitle: "Caractéristiques",
    descriptionTitle: "Description",
    name: "Nom du bien",
    type: "Type de propriété",
    typePlaceholder: "Choisir un type",
    // Absente de la maquette, ajoutée à la demande : obligatoire comme le type.
    category: "Catégorie",
    categoryPlaceholder: "Choisir une catégorie",
    // La recherche d'un type ou d'une catégorie ne trouve rien.
    optionsEmpty: "Aucun résultat",
    optionsError: "Impossible de charger les types et catégories de biens.",
    optionsRetry: "Réessayer",
    tagline: "Accroche",
    taglineHint: "Phrase courte qui résume le bien",
    // « … · 50 caractères maximum » : le nombre vient du schéma.
    charactersMax: "caractères maximum",
    furnished: "Bien meublé",
    furnishedHint: "Le mobilier est inclus dans le bien",
    chest: "Coffre de stockage",
    chestOptions: {
      none: { label: "Pas de coffre", description: "Aucun stockage" },
      onRequest: { label: "Sur demande", description: "Selon la négociation" },
      chest: { label: "Avec coffre", description: "Capacité définie" },
    },
    chestCapacity: "Capacité du coffre",
    chestCapacityUnit: "kg",
    description: "Texte de présentation",
    descriptionHint:
      "Affiché sur la fiche publique du catalogue. Rédaction en ligne, sans quitter l'étape.",
    // Sous la ligne, quand il y a un texte : le nombre de caractères lus (sans la syntaxe Markdown).
    descriptionCount: (count: number) =>
      `${count.toLocaleString("fr-FR")} caractère${count > 1 ? "s" : ""}`,
    write: "Rédiger",
    edit: "Modifier",
    // La fenêtre de rédaction ouverte par « Rédiger » / « Modifier ».
    descriptionModal: {
      title: "Texte de présentation",
      description: "Affiché sur la fiche publique du catalogue.",
      label: "Texte de présentation du bien",
      hint: "Le Markdown est accepté, saisi ou collé.",
      confirm: "Valider",
    },
    // Étape 2 — Adresse et localisation.
    address: "Adresse",
    // Les deux coordonnées du jeu (facultatives, mais l'une ne va pas sans l'autre) et la lettre de
    // leur axe, collée dans le champ.
    coordinateX: "Coordonnée X",
    coordinateY: "Coordonnée Y",
    axisX: "X",
    axisY: "Y",
    mapPreview: "Emplacement du bien sur la carte",
    openMap: "Ouvrir la carte",
    // La fenêtre « Coordonnées GPS » ouverte par « Ouvrir la carte ».
    locationModal: {
      title: "Coordonnées GPS",
      description: "Placez le repère à l'emplacement exact du bien",
      map: "Carte : cliquez pour placer le repère",
      hint: "Cliquez sur la carte pour déplacer le repère, ou saisissez les valeurs à la main.",
      confirm: "Valider la position",
    },
    // Étape 3 — Commercialisation : le mode (location, vente, ou les deux), les prix qu'il demande
    // (l'autre est grisé et enregistré à 0), puis deux interrupteurs indépendants.
    commercialModeTitle: "Mode de commercialisation",
    commercialMode: "Mode de commercialisation",
    commercialModes: {
      rental: { label: "Location", description: "Loyer uniquement" },
      sale: { label: "Vente", description: "Prix de vente uniquement" },
      both: {
        label: "Location et vente",
        description: "Les deux prix sont saisis",
      },
    },
    pricesTitle: "Prix",
    rentalPrice: "Prix de location",
    salePrice: "Prix de vente",
    priceHint: "Entrer la valeur en nombre",
    currency: "$",
    onlineTitle: "Mise en ligne",
    online: "Mise en ligne",
    onlineHint:
      "Le bien est visible dans le catalogue public dès sa publication",
    availability: "Bien disponible",
    availabilityHint:
      "Désactivé : le bien reste visible dans le catalogue, mais on ne peut ni l'acheter ni le louer",
  },
  dialog: {
    deleteTitle: "Supprimer ce bien ?",
    deleteManyTitle: "Supprimer",
    deleteDescription:
      "Le bien disparaît de la liste et du catalogue. Ses ventes et locations restent dans l'historique de l'agence.",
    deleteManyDescription:
      "Les biens disparaissent de la liste et du catalogue. Leurs ventes et locations restent dans l'historique de l'agence.",
    // « + 3 autres » : au-delà de cinq noms, la liste se résume.
    others: "autres",
  },
} as const
