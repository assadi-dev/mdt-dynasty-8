// Textes de l'interface de la page Comptes, hors titre et description de page (ils viennent de
// `APP_PAGES`). Suspendre, lever la suspension et attribuer un rôle ouvrent les fenêtres de la page
// Employés : leurs textes et leurs toasts sont dans `EMPLOYEE`.
export const ACCOUNT = {
  table: {
    label: "Liste des comptes",
  },
  // En-têtes des colonnes, aussi affichés dans le menu « Colonnes ».
  column: {
    account: "Compte",
    role: "Rôle",
    status: "Statut",
    lastSignInAt: "Dernière connexion",
    createdAt: "Créé le",
  },
  search: {
    label: "Rechercher un compte",
    placeholder: "Nom, identifiant…",
  },
  filter: {
    status: {
      label: "Filtrer par statut",
      all: "Tous",
      active: "Actifs",
      suspended: "Suspendus",
    },
    role: {
      label: "Filtrer par rôle",
      all: "Tous les rôles",
      search: "Rechercher un rôle…",
      empty: "Aucun rôle trouvé.",
    },
    reset: "Effacer les filtres",
  },
  status: {
    active: "Actif",
    suspended: "Suspendu",
  },
  // La ligne du compte connecté : ses actions passent par « Mon profil ».
  self: "Vous",
  noRole: "Sans rôle",
  // Aucune session ouverte : l'app ne garde pas d'historique des connexions.
  neverSignedIn: "—",
  empty: {
    title: "Aucun compte",
    description: "Les comptes naissent avec les fiches de la page Employés.",
    searchTitle: "Aucun compte trouvé",
    searchDescription:
      "Aucun compte ne correspond à la recherche ou aux filtres.",
  },
  rowAction: {
    suspend: "Suspendre",
    lift: "Lever la suspension",
    changeRole: "Attribuer un rôle",
    resetPassword: "Réinitialiser le mot de passe",
    revokeSessions: "Déconnecter tous les appareils",
    edit: "Modifier",
    delete: "Supprimer",
  },
  revokeSessions: {
    title: "Déconnecter tous les appareils",
    // « Déconnecter 3 comptes de tous leurs appareils »
    titleMany: "Déconnecter",
    titleManySuffix: "comptes de tous leurs appareils",
    description:
      "Toutes les sessions ouvertes du compte sont fermées : il devra se reconnecter sur chaque appareil. Son mot de passe ne change pas.",
    descriptionMany:
      "Toutes les sessions ouvertes de ces comptes sont fermées : chacun devra se reconnecter sur chaque appareil. Leurs mots de passe ne changent pas.",
  },
  // « Tout déconnecter » (barre d'outils) : les sessions de tous les comptes connectés que l'on gère.
  revokeAll: {
    title: "Déconnecter tous les comptes ?",
    description:
      "Les sessions de tous les comptes connectés que vous gérez sont fermées, sur tous leurs appareils : chacun devra se reconnecter. Votre propre session reste ouverte.",
    // « 3 comptes déconnectés. »
    doneOne: "compte déconnecté.",
    doneMany: "comptes déconnectés.",
    none: "Aucun compte connecté à déconnecter.",
  },
  // « Modifier » ouvre la fenêtre « Modifier la fiche » de la page Employés, une fois la fiche chargée.
  edit: {
    loading: "Chargement de la fiche…",
  },
  resetPassword: {
    title: "Réinitialiser le mot de passe",
    description:
      "Un nouveau mot de passe est généré : vous ne le choisissez pas. L'ancien cesse de fonctionner et toutes les sessions du compte sont fermées.",
    resultTitle: "Nouveau mot de passe",
    resultDescription:
      "Transmettez-le à son titulaire : il n'est montré qu'ici, une seule fois.",
    password: "Mot de passe",
    copy: "Copier le mot de passe",
    copied: "Mot de passe copié.",
    copyFailed: "Impossible de copier le mot de passe.",
  },
  button: {
    confirmResetPassword: "Réinitialiser",
    resettingPassword: "Réinitialisation…",
    done: "J'ai noté le mot de passe",
    confirmRevokeSessions: "Déconnecter",
    // Ouvre la fenêtre d'ajout de la page Employés : le compte naît avec sa fiche.
    create: "Créer un compte",
    revokeAll: "Tout déconnecter",
    revokingAll: "Déconnexion…",
    // Les actions groupées de la barre de sélection.
    suspendMany: "Suspendre",
    liftMany: "Lever la suspension",
    changeRoleMany: "Attribuer un rôle",
    revokeSessionsMany: "Déconnecter",
    deleteMany: "Supprimer",
    revokingSessions: "Déconnexion…",
  },
  success: {
    resetPassword: "Mot de passe réinitialisé.",
    revokeSessions: "Compte déconnecté de tous ses appareils.",
    revokeSessionsMany: "Comptes déconnectés de tous leurs appareils.",
  },
  error: {
    resetPassword: "Le mot de passe n'a pas pu être réinitialisé.",
    revokeSessions: "Impossible de déconnecter le compte.",
    revokeAll: "Impossible de déconnecter les comptes.",
    revokeSessionsMany: "Impossible de déconnecter les comptes.",
  },
  // Le toast d'une action multiple dont une partie seulement a réussi.
  partial: {
    revokeSessionsMany: "Certains comptes n'ont pas pu être déconnectés.",
  },
} as const
