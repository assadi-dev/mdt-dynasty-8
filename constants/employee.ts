// Textes de l'interface liés aux employés, hors titre et description de page (ils viennent de
// `APP_PAGES`). Les toasts (`success` / `error`) viendront avec les actions.
export const EMPLOYEE = {
  table: {
    label: "Liste des employés",
  },
  // En-têtes des colonnes, aussi affichés dans le menu « Colonnes ».
  column: {
    employee: "Employé",
    grade: "Grade",
    zone: "Zone",
    iban: "IBAN",
    phone: "Téléphone",
    createdAt: "Ajouté le",
    updatedAt: "Modifié le",
  },
  search: {
    label: "Rechercher un employé",
    placeholder: "Nom, téléphone, IBAN…",
  },
  filter: {
    status: {
      label: "Filtrer par statut",
      all: "Tous",
      active: "Actifs",
      suspended: "Suspendus",
    },
    grade: {
      label: "Filtrer par grade",
      all: "Tous les grades",
      search: "Rechercher un grade…",
      empty: "Aucun grade trouvé.",
    },
    zone: {
      label: "Filtrer par zone",
      all: "Toutes les zones",
      search: "Rechercher une zone…",
      empty: "Aucune zone trouvée.",
    },
    reset: "Effacer les filtres",
  },
  form: {
    editTitle: "Modifier la fiche",
    // Rappel sous le formulaire de modification : le grade n'est pas un simple libellé.
    gradeNote:
      "Le grade est le rôle du compte de connexion : le modifier change ses droits d'accès.",
    createTitle: "Ajouter un employé",
    createDescription:
      "La fiche apparaît sur le trombinoscope dès sa création.",
    lastName: "Nom",
    firstName: "Prénom",
    grade: "Grade",
    gradePlaceholder: "Choisir un grade",
    // « Stagiaire · Rang 06 »
    level: "Rang",
    gender: "Genre",
    phone: "N° Téléphone",
    // Un exemple de ce qui suit le préfixe verrouillé « 555- » (`PhoneField`).
    phonePlaceholder: "0000",
    iban: "IBAN",
    ibanPlaceholder: "Ex. DUPONT",
    // L'affectation : les zones où l'employé travaille (champ à choix multiples, facultatif).
    zones: {
      label: "Affectation",
      optional: "Facultatif",
      placeholder: "Choisir des zones",
      hint: "Les zones où l'employé travaille.",
      empty: "Aucune zone n'est encore définie.",
      noResult: "Aucune zone trouvée.",
      remove: (name: string) => `Retirer ${name}`,
      // Les zones choisies au-delà des jetons affichés : « +2 autres ».
      more: (count: number) => `+${count} ${count > 1 ? "autres" : "autre"}`,
      loadError: "Impossible de charger les zones.",
    },
    // Les étapes : pastilles sans libellé à l'écran, noms lus par un lecteur d'écran.
    steps: {
      label: "Étapes du formulaire",
      names: ["Fiche de l'employé", "Compte de connexion"],
    },
    email: "Email",
    // L'identifiant seul : le domaine est affiché à côté, verrouillé.
    loginPlaceholder: "prenom.nom",
    // Le bouton « Vérifier » du champ : demande au serveur si un compte porte déjà cet identifiant.
    checkLogin: {
      // L'info-bulle du bouton, au survol et au focus.
      tooltip: "Vérifier la validité de l'email",
      idle: "Vérifier",
      pending: "Vérification…",
      success: "Disponible",
      error: "Indisponible",
      // Lu par un lecteur d'écran quand le résultat arrive (le bouton, lui, se contente de changer).
      successMessage: "Cet identifiant est libre.",
      // Une panne ou un réseau coupé : pas de message de l'API à montrer.
      failed: "Impossible de vérifier l'identifiant.",
    },
    password: "Mot de passe",
    passwordHint: "Notez-le : il n'est montré qu'ici.",
    regeneratePassword: "Générer un autre mot de passe",
    copyPassword: "Copier le mot de passe",
  },
  gender: {
    male: "Homme",
    female: "Femme",
  },
  success: {
    create: "Employé ajouté.",
    update: "Fiche modifiée.",
    updatePhoto: "Photo mise à jour.",
    removePhoto: "Photo retirée.",
    changeRole: "Grade attribué.",
    changeRoleMany: "Grades attribués.",
    assignZone: "Affectation modifiée.",
    assignZoneMany: "Affectation modifiée pour les employés.",
    removeZone: "Affectation retirée.",
    removeZoneMany: "Affectation retirée pour les employés.",
    delete: "Employé supprimé.",
    deleteMany: "Employés supprimés.",
    suspend: "Employé suspendu.",
    suspendMany: "Employés suspendus.",
    lift: "Suspension levée.",
    liftMany: "Suspensions levées.",
    copyPassword: "Mot de passe copié.",
    copyPhone: "Numéro copié.",
    copyIban: "IBAN copié.",
    copyEmail: "Email copié.",
  },
  error: {
    create: "Impossible d'ajouter l'employé.",
    update: "Impossible de modifier la fiche.",
    updatePhoto: "Impossible de changer la photo.",
    removePhoto: "Impossible de retirer la photo.",
    changeRole: "Impossible d'attribuer le grade.",
    changeRoleMany: "Impossible d'attribuer les grades.",
    assignZone: "Impossible de modifier l'affectation.",
    assignZoneMany: "Impossible de modifier l'affectation des employés.",
    delete: "Impossible de supprimer l'employé.",
    deleteMany: "Impossible de supprimer les employés.",
    suspend: "Impossible de suspendre l'employé.",
    suspendMany: "Impossible de suspendre les employés.",
    lift: "Impossible de lever la suspension.",
    liftMany: "Impossible de lever les suspensions.",
    copyPassword: "Impossible de copier le mot de passe.",
    copy: "Impossible de copier.",
  },
  // Le toast d'une action multiple dont une partie seulement a réussi.
  partial: {
    deleteMany: "Certains employés n'ont pas pu être supprimés.",
    suspendMany: "Certains employés n'ont pas pu être suspendus.",
    changeRoleMany: "Certains grades n'ont pas pu être attribués.",
    assignZoneMany:
      "L'affectation n'a pas pu être modifiée pour certains employés.",
    liftMany: "Certaines suspensions n'ont pas pu être levées.",
  },
  // La fenêtre « Changer ma photo » (« Mon profil ») : photo carrée 1:1, recadrée avant l'envoi. Réservée à
  // l'employé lui-même, ou qui a `employee:update-photo` / le rôle système (par l'API).
  photoModal: {
    // Le nom accessible du bouton appareil photo posé sur l'avatar de la carte.
    open: "Changer ma photo",
    title: "Changer ma photo",
    // Le titre depuis le menu d'une ligne de la page Employés (la sienne ou, pour un Admin, celle d'un autre).
    titleRow: "Changer la photo",
    description: "Photo carrée 1:1 : elle est recadrée avant l'envoi.",
    // Sous le bandeau de dépôt : la photo actuelle, ou le cadre d'initiales.
    current: "Photo actuelle",
    empty: "Pas de photo pour l'instant",
    submit: "Enregistrer la photo",
    saving: "Enregistrement…",
  },
  // La fenêtre « Affecter à un secteur » (les zones où l'employé travaille), pour un employé (action de ligne) comme
  // pour plusieurs (sélection) : un menu à choix multiple des secteurs. Le choix **remplace** l'affectation actuelle ;
  // un menu vide la retire.
  assignZone: {
    title: "Affecter à un secteur",
    // « Affecter 3 employés à un secteur »
    manyTitle: (count: number) => `Affecter ${count} employés à un secteur`,
    description: "Remplace l'affectation actuelle de l'employé.",
    manyDescription: "Remplace l'affectation actuelle de chaque employé.",
    // Le libellé du menu, et son invite tant qu'aucun secteur n'est choisi.
    label: "Secteurs",
    placeholder: "Choisir des secteurs",
    // Sous le menu, une fois tous les secteurs décochés : ce que la confirmation va faire.
    noneHint: "Aucun secteur : l'affectation sera retirée.",
    loading: "Chargement des secteurs…",
    loadError: "Impossible de charger les secteurs.",
    empty:
      "Aucun secteur n'existe encore. Ajoutez-en dans la page Marges, taxes et secteurs.",
  },
  // La fenêtre « Attribuer un grade » : le grade actuel de l'employé, puis le choix du nouveau.
  changeRole: {
    title: "Attribuer un grade",
    // « Attribuer un grade à 3 employés »
    titleMany: "Attribuer un grade à",
    current: "Grade actuel",
    next: "Nouveau grade",
  },
  // La confirmation « Lever la suspension », pour un employé (action de ligne) comme pour plusieurs
  // (sélection).
  lift: {
    title: "Lever la suspension ?",
    // « Lever la suspension de 3 employés ? »
    titleMany: "Lever la suspension de",
    description:
      "Le compte retrouve son accès immédiatement. La suspension reste dans l'historique, avec sa fin ramenée à maintenant.",
    descriptionMany:
      "Les comptes retrouvent leur accès immédiatement. Les suspensions restent dans l'historique, avec leur fin ramenée à maintenant.",
  },
  // La fenêtre « Suspendre » (un employé par l'action de ligne, plusieurs par la sélection).
  suspend: {
    title: "Suspendre l'employé",
    // « Suspendre 3 employés »
    titleMany: "Suspendre",
    // « Dominic Weston, Marc Dupont et 2 autres »
    and: "et",
    other: "autre",
    others: "autres",
    start: "Début",
    end: "Fin",
    datePlaceholder: "Choisir une date",
    // La fin d'une suspension sans durée : le champ est grisé.
    endIndefinite: "Jusqu'à la levée",
    indefinite: "Durée indéterminée",
    indefiniteHint:
      "Sans date de fin : le compte reste bloqué jusqu'à ce que la suspension soit levée.",
    endHint: "Le jour de fin est compris : le compte rouvre le lendemain.",
    reason: "Motif",
    reasonPlaceholder: "Ex. Absences répétées",
    note: "Le compte est bloqué dès la validation et ses sessions sont fermées.",
    noteMany:
      "Les comptes sont bloqués dès la validation et leurs sessions sont fermées.",
  },
  // La confirmation de suppression, pour un employé (action de ligne) comme pour plusieurs
  // (sélection).
  dialog: {
    deleteTitle: "Supprimer cet employé ?",
    deleteManyTitle: "Supprimer",
    deleteDescription:
      "Son compte de connexion est supprimé avec sa fiche. Ses ventes, locations et clients restent dans l'historique de l'agence.",
    deleteManyDescription:
      "Leurs comptes de connexion sont supprimés avec leurs fiches. Leurs ventes, locations et clients restent dans l'historique de l'agence.",
    others: "autres",
  },
  button: {
    create: "Ajouter un employé",
    submitCreate: "Ajouter l'employé",
    submitUpdate: "Enregistrer",
    // La fenêtre « Attribuer un grade ».
    submitChangeRole: "Confirmer",
    next: "Suivant",
    back: "Retour",
    saving: "Enregistrement…",
    assigning: "Attribution…",
    // La fenêtre « Affecter à un secteur ».
    confirmAssignZone: "Affecter",
    confirmRemoveZone: "Retirer l'affectation",
    assigningZone: "Affectation…",
    // La confirmation de suppression.
    delete: "Supprimer",
    deleting: "Suppression…",
    // La fenêtre « Suspendre ».
    submitSuspend: "Suspendre",
    suspending: "Suspension…",
    // La confirmation « Lever la suspension ».
    confirmLift: "Lever la suspension",
    lifting: "Levée…",
    // Les actions groupées de la barre de sélection.
    suspendMany: "Suspendre",
    liftMany: "Lever la suspension",
    assignZoneMany: "Affecter à un secteur",
    deleteMany: "Supprimer",
  },
  // Le menu « ⋮ » d'une ligne, dans l'ordre d'affichage.
  rowAction: {
    changeRole: "Attribuer un grade",
    assignZone: "Affecter à un secteur",
    changePhoto: "Changer la photo",
    edit: "Modifier",
    delete: "Supprimer",
    suspend: "Suspendre",
    lift: "Lever la suspension",
  },
  // Le panneau de détail (maquette `RbeMX`), ouvert par l'avatar et le nom d'une ligne.
  detail: {
    // « Afficher la fiche de Dominic Weston »
    open: "Afficher la fiche de",
    // « Fiche de Dominic Weston »
    panelLabel: "Fiche de",
    loading: "Chargement de la fiche…",
    close: "Fermer la fiche",
    // La pastille en haut à gauche du portrait (`employee:update-photo` ou rôle système).
    changePhoto: "Changer la photo",
    contact: "Coordonnées",
    phone: "Téléphone",
    iban: "IBAN",
    // L'affectation : les zones où l'employé travaille (« Zone » pour une seule, « Zones » pour plusieurs).
    assignment: "Affectation",
    zone: "Zone",
    zones: "Zones",
    copyPhone: "Copier le numéro de téléphone",
    copyIban: "Copier l'IBAN",
    // L'email du compte : le nom du bouton, et le mot de son info-bulle au survol.
    copyEmail: "Copier l'email",
    copyTooltip: "Copier",
    account: "Compte de connexion",
    accountActive: "Actif",
    accountSuspended: "Suspendu",
    accountHint:
      "Le grade est le rôle du compte : il définit aussi ses permissions.",
    noAccount: "Cet employé n'a pas de compte de connexion.",
    edit: "Modifier la fiche",
    delete: "Supprimer l'employé",
    notFound: "Employé introuvable.",
    error: "Impossible de charger la fiche.",
    retry: "Réessayer",
  },
  account: {
    active: "Compte actif",
    suspended: "Compte suspendu",
    none: "Sans compte",
  },
  noGrade: "Sans grade",
  // Un employé qui n'est affecté à aucune zone (tableau et panneau de détail).
  noZone: "Non affecté",
  // Une valeur absente dans une cellule (pas d'IBAN, pas de téléphone).
  noValue: "—",
  empty: {
    title: "Aucun employé",
    description: "Les employés ajoutés apparaîtront ici.",
    searchTitle: "Aucun résultat",
    searchDescription:
      "Aucun employé ne correspond à votre recherche ou à vos filtres.",
  },
} as const
