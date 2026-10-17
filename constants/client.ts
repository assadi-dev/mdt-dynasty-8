// Textes de l'interface liés aux clients, hors titre et description de page (ils viennent de
// `APP_PAGES`). `success` / `error` : toasts d'une action, une clé par action. L'erreur reste
// générique ; le détail d'un refus (4xx) s'ajoute en description (`userFacingMessage`).
// `partial` : le toast d'une action multiple dont une partie seulement a réussi.
export const CLIENT = {
  success: {
    create: "Client ajouté.",
    update: "Client mis à jour.",
    delete: "Client supprimé.",
    deleteMany: "Clients supprimés.",
  },
  error: {
    create: "Impossible d'ajouter le client.",
    update: "Impossible de mettre à jour le client.",
    delete: "Impossible de supprimer le client.",
    deleteMany: "Impossible de supprimer les clients.",
  },
  partial: {
    deleteMany: "Certains clients n'ont pas pu être supprimés.",
  },
  button: {
    create: "Ajouter un client",
    update: "Enregistrer",
    delete: "Supprimer",
    deleteMany: "Supprimer la sélection",
  },
} as const
