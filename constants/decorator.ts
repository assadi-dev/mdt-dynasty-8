// Textes de l'interface liés aux décorateurs, hors titre et description de page (ils viennent de
// `APP_PAGES`). Les textes du formulaire (ajout et modification) viendront avec sa fenêtre.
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
    // Le pied du panneau.
    delete: "Supprimer le décorateur",
  },
  success: {
    create: "Décorateur ajouté.",
    update: "Fiche modifiée.",
    updatePhoto: "Photo enregistrée.",
    delete: "Décorateur supprimé.",
    deleteMany: "Décorateurs supprimés.",
    copyPhone: "Numéro copié.",
    copyEmail: "Email copié.",
  },
  error: {
    create: "Impossible d'ajouter le décorateur.",
    update: "Impossible de modifier la fiche.",
    updatePhoto: "Impossible d'enregistrer la photo.",
    delete: "Impossible de supprimer le décorateur.",
    deleteMany: "Impossible de supprimer les décorateurs.",
    copy: "Impossible de copier.",
  },
  // Le toast d'une action multiple dont une partie seulement a réussi.
  partial: {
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
  },
  button: {
    // La confirmation de suppression.
    delete: "Supprimer",
    deleting: "Suppression…",
    // L'action groupée de la barre de sélection.
    deleteMany: "Supprimer",
  },
  // Le menu « ⋮ » d'une ligne, dans l'ordre d'affichage (la suppression en dernier).
  rowAction: {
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
