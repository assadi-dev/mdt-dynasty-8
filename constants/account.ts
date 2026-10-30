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
    description:
      "Toutes les sessions ouvertes du compte sont fermées : il devra se reconnecter sur chaque appareil. Son mot de passe ne change pas.",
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
    revokingSessions: "Déconnexion…",
  },
  success: {
    resetPassword: "Mot de passe réinitialisé.",
    revokeSessions: "Compte déconnecté de tous ses appareils.",
  },
  error: {
    resetPassword: "Le mot de passe n'a pas pu être réinitialisé.",
    revokeSessions: "Impossible de déconnecter le compte.",
  },
} as const
