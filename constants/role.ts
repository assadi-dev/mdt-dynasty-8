// Textes de l'interface liés aux rôles, hors titre et description de page (ils viennent de
// `APP_PAGES`). `success` / `error` : toasts d'une action, une clé par action. L'erreur reste
// générique ; le détail d'un refus (4xx) s'ajoute en description (`userFacingMessage`).
// Les libellés des pages et des actions du catalogue sont dans `constants/permissions.ts`.
export const ROLE = {
  success: {
    create: "Rôle créé.",
    update: "Rôle enregistré.",
    delete: "Rôle supprimé.",
  },
  error: {
    create: "Impossible de créer le rôle.",
    update: "Impossible d'enregistrer le rôle.",
    delete: "Impossible de supprimer le rôle.",
  },
  button: {
    create: "Créer un rôle",
    // Le bouton de la fenêtre de création : l'étape suivante est la configuration des actions.
    createAndConfigure: "Créer et configurer",
    creating: "Création…",
    save: "Enregistrer le rôle",
    saving: "Enregistrement…",
    discard: "Annuler les modifications",
    duplicate: "Dupliquer",
    duplicateRole: "Dupliquer ce rôle",
    rename: "Renommer le rôle",
    delete: "Supprimer",
    deleteAndReassign: "Réaffecter et supprimer",
    deleteRole: "Supprimer le rôle",
    deleting: "Suppression…",
    cancel: "Annuler",
  },
  kind: {
    system: "Rôle système",
    default: "Rôle par défaut",
    custom: "Rôle personnalisé",
  },
  badge: {
    system: "SYSTÈME",
    default: "PAR DÉFAUT",
  },
  // Début de la ligne sous le nom d'un rôle du système ou par défaut (« Système · 1 membre »).
  kindShort: {
    system: "Système",
    default: "Par défaut",
  },
  // Le panneau des rôles, à gauche.
  panel: {
    title: "Rôles",
    subtitle: "Classés par rang · un rôle ne gère que ceux situés sous lui",
    list: "Liste des rôles",
    countOne: "rôle",
    countMany: "rôles",
    open: "Ouvrir le rôle",
    locked: "Ce rôle est en lecture seule pour vous.",
    rulesTitle: "Règles de gestion",
    rules:
      "Admin est au-dessus de tout. Les rôles Patron, Manageur et Employé ne sont modifiables et supprimables que par l'Admin. Seul l'Admin peut supprimer un rôle.",
  },
  rank: "Rang",
  member: {
    one: "membre",
    many: "membres",
    none: "Aucun membre",
  },
  action: {
    one: "action",
    many: "actions",
  },
  // Les deux onglets de l'éditeur.
  tab: {
    permissions: "Permissions",
    members: "Membres",
  },
  // La bannière d'un rôle que l'utilisateur ne peut pas modifier, selon le cas.
  readOnly: {
    title: "Lecture seule",
    system:
      "ce rôle reçoit toutes les actions, y compris celles ajoutées plus tard.",
    default: "ce rôle n'est modifiable que par l'Admin.",
    custom: "ce rôle est de rang égal ou supérieur au vôtre.",
    noPermission: "vous n'avez pas le droit de modifier les rôles.",
    hint: "Pour créer un rôle proche, dupliquez-le puis retirez les actions inutiles.",
  },
  editor: {
    renameLabel: "Nom du rôle",
    renameHint: "Entrée pour valider, Échap pour annuler.",
    actionsLabel: "Actions autorisées",
    actionsHint: "Choisissez une page, puis cochez ses actions",
    actionsReadOnly: "Lecture seule",
    selectedOne: "action sélectionnée",
    selectedMany: "actions sélectionnées",
    allGranted: "toutes accordées",
    pageOne: "page",
    pageMany: "pages",
    summaryTitle: "Récapitulatif du rôle",
    noAccess: "Aucun accès",
    editPage: "Modifier les actions de",
    loadError: "Impossible de charger les rôles.",
  },
  // La liste déroulante en cascade (pages, puis actions).
  picker: {
    searchPages: "Rechercher une page ou une action…",
    searchActions: "Rechercher dans",
    back: "Retour aux pages",
    required: "Requis",
    included: "Inclus",
    systemOnly: "Admin",
    notGrantable: "Vous ne possédez pas cette action.",
    systemOnlyHint: "Réservée au rôle Admin.",
    added: "Ajouté · non enregistré",
    removed: "Retiré · non enregistré",
    selectAll: "Tout cocher",
    clearAll: "Effacer toute la sélection",
    grantAll: "Tout accorder",
    clearPage: "Effacer la sélection de cette page",
    results: "résultat",
    resultsMany: "résultats",
    noResult: "Aucune action ne correspond.",
    impliedHint:
      "Cocher une action coche aussi « Voir » sur la page concernée.",
    none: "Aucune",
  },
  // La barre d'enregistrement, en bas de l'éditeur.
  publish: {
    one: "modification non enregistrée",
    many: "modifications non enregistrées",
    renamed: "Nom modifié",
    added: "ajouté",
    removed: "retiré",
  },
  members: {
    empty: "Aucun membre n'a ce rôle.",
    emptyHint: "Attribuez-le depuis la page Employés.",
    loadError: "Impossible de charger les membres.",
  },
  // La fenêtre de création et de duplication.
  form: {
    createTitle: "Créer un rôle",
    createDescription:
      "Vous configurerez ses actions page par page à l'étape suivante.",
    duplicateTitle: "Dupliquer le rôle",
    duplicateDescription:
      "Le nouveau rôle reprend les actions de celui-ci ; vous les ajusterez à l'étape suivante.",
    name: "Nom du rôle",
    namePlaceholder: "Négociateur",
    nameHint: "Affiché sur le trombinoscope et sur le profil des membres.",
    start: "Point de départ",
    startZero: "Partir de zéro",
    startZeroHint: "Aucune action cochée",
    startCopy: "Copier un rôle",
    startCopyHint: "Reprend ses actions",
    copyOf: "Rôle à copier",
    copyPlaceholder: "Choisir un rôle",
    copyRequired: "Choisissez le rôle à copier.",
    position: "Position dans la hiérarchie",
    positionHint:
      "Un rôle ne peut être placé que sous le vôtre dans la hiérarchie.",
    positionPlaceholder: "Choisir une position",
    info: "Les actions disponibles sont définies par l'application (ex. client:create). Vous ne pouvez accorder que celles que vous possédez vous-même.",
  },
  // La fenêtre de suppression.
  dialog: {
    deleteTitle: "Supprimer le rôle",
    deleteDescriptionNone: "Aucun membre n'a ce rôle : il sera supprimé.",
    deleteDescriptionOne:
      "1 membre a ce rôle. Choisissez le rôle qu'il recevra avant la suppression.",
    deleteDescriptionMany:
      "membres ont ce rôle. Choisissez le rôle qu'ils recevront avant la suppression.",
    reassign: "Réaffecter les membres au rôle",
    reassignRequired: "Obligatoire : un membre ne peut pas rester sans rôle.",
    reassignPlaceholder: "Choisir un rôle",
    warning:
      "Action définitive, réservée à l'Admin. Les actions du rôle seront supprimées.",
    others: "autres",
  },
} as const
