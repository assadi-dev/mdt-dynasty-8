// Textes de l'interface du trombinoscope, hors titre et description de page (ils viennent de
// `APP_PAGES`). Le trombinoscope ne fait que lire l'équipe : seule la copie d'un numéro est une action
// faillible, d'où ses toasts (`success` / `error`).
export const TEAM_MEMBER = {
  success: {
    copyPhone: "Numéro copié.",
  },
  error: {
    copyPhone: "Impossible de copier le numéro.",
  },
  card: {
    list: "Membres de l'équipe",
    // Le monogramme à la place d'une photo absente (ou qui ne charge pas).
    noPhoto: "Photo non renseignée",
    noPhone: "Aucun numéro",
    // Un compte sans rôle (donnée ancienne) n'a pas de grade.
    noRole: "Sans grade",
    // Le bouton rond qui apparaît au survol de la carte : « Copier le numéro de Dominic Weston ».
    copyPhone: "Copier le numéro de",
  },
  count: {
    one: "membre",
    many: "membres",
  },
  search: {
    placeholder: "Rechercher un membre (nom, téléphone)...",
    label: "Rechercher un membre",
    reset: "Effacer la recherche",
  },
  empty: {
    title: "Aucun membre",
    description: "Les employés de l'agence apparaissent ici.",
    searchTitle: "Aucun résultat",
    searchDescription: "Aucun membre ne correspond à votre recherche.",
  },
} as const
