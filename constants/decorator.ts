// Textes de l'interface liés aux décorateurs, hors titre et description de page (ils viennent de
// `APP_PAGES`). Les toasts (`success` / `error`) et les textes des fenêtres viendront avec les actions.
export const DECORATOR = {
  table: {
    label: "Liste des décorateurs",
  },
  // En-têtes des colonnes, aussi affichés dans le menu « Colonnes ».
  column: {
    decorator: "Décorateur",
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
  },
  success: {
    copyPhone: "Numéro copié.",
    copyEmail: "Email copié.",
  },
  error: {
    copy: "Impossible de copier.",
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
