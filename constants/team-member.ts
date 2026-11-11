// Textes de l'interface du trombinoscope, hors titre et description de page (ils viennent de
// `APP_PAGES`). Le trombinoscope ne fait que lire l'équipe : seule la copie d'un numéro est une action
// faillible, d'où ses toasts (`success` / `error`). Les libellés de la fiche qui existent déjà dans
// la page Employés (téléphone, IBAN, affectation, compte…) se lisent dans `EMPLOYEE.detail`.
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
    // Le bouton qui couvre la carte et ouvre la fiche : « Afficher la fiche de Dominic Weston ».
    open: "Afficher la fiche de",
  },
  // La fenêtre de fiche d'un membre : un clic sur sa carte l'ouvre.
  detail: {
    // L'identité de l'employé : genre et date de naissance (lues avec la fiche, `employee:read`).
    identity: "Identité",
    gender: "Genre",
    birthDate: "Date de naissance",
    // Les grades sans `employee:read` ne lisent que ce que la carte montre déjà.
    restricted:
      "Les autres informations de la fiche sont réservées aux membres autorisés.",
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
