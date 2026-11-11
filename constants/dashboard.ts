// Textes du tableau de bord (`app/(private)/dashboard/`).
export const DASHBOARD = {
  kpis: {
    label: "Indicateurs",
    revenue: "Revenu Total",
    rentals: "Locations",
    sales: "Ventes",
    clients: "Total Clients",
    week: "Semaine",
    total: "au total",
    // Quand une période est choisie, les compteurs ne sont plus « au total ».
    inPeriod: "sur la période",
    since: "depuis le",
  },
  // Le sélecteur de période de la page.
  period: {
    label: "Période",
    all: "Toute la période",
    since: "Depuis le",
    until: "Jusqu'au",
    presets: {
      label: "Périodes prédéfinies",
      today: "Aujourd'hui",
      last7: "7 derniers jours",
      last30: "30 derniers jours",
      thisWeek: "Cette semaine",
      thisMonth: "Ce mois-ci",
      lastMonth: "Le mois dernier",
      thisYear: "Cette année",
    },
    calendar: "Choisir les jours",
    // Ce que filtre la période : la date de début du contrat, pas les loyers payés dans la période.
    hint: "Contrats commencés pendant la période",
    pick: "Choisissez le premier et le dernier jour",
    apply: "Appliquer",
  },
  revenueByTransactionType: {
    title: "Chiffre d'affaires en $",
    modes: {
      label: "Mode de commercialisation",
      rental: "Locations",
      sale: "Ventes",
    },
    note: "Part de chaque type de transaction dans le chiffre d'affaires",
    empty: "Aucun chiffre d'affaires pour le moment.",
  },
  // Le chiffre d'affaires de chaque secteur (les zones : « secteur » est le mot de l'interface). Le filtre est
  // à choix multiple : aucun choix = tous les secteurs.
  revenueByZone: {
    title: "Chiffre d'affaires par secteur",
    filter: {
      label: "Filtrer par secteur",
      all: "Tous les secteurs",
      search: "Rechercher un secteur",
      empty: "Aucun secteur trouvé.",
    },
    note: "Part de chaque secteur dans le chiffre d'affaires",
    empty: "Aucun chiffre d'affaires pour le moment.",
  },
  // Les noms qui se mettent au pluriel (`pluralize`) : « 15 locations · 0 vente ».
  nouns: {
    rental: { one: "location", other: "locations" },
    sale: { one: "vente", other: "ventes" },
  },
  announcements: {
    title: "Annonces",
    // La pastille de la carte, tant que la page des annonces n'existe pas.
    soon: "Bientôt disponible",
  },
  activityByWeekday: {
    title: "Total des Ventes et Locations",
    subtitle: "Par jour de la semaine",
    rentals: "Locations",
    sales: "Ventes",
    // Dans l'infobulle d'une barre : ce que les contrats du jour ont rapporté.
    revenue: "Revenu",
    // Les deux compteurs, qui choisissent ce que le graphique compte.
    filter: "Données du graphique",
    chart: "Activité par jour de la semaine",
    // Du lundi au dimanche, comme `weekday` (0 à 6).
    weekdays: [
      { short: "Lun", long: "Lundi" },
      { short: "Mar", long: "Mardi" },
      { short: "Mer", long: "Mercredi" },
      { short: "Jeu", long: "Jeudi" },
      { short: "Ven", long: "Vendredi" },
      { short: "Sam", long: "Samedi" },
      { short: "Dim", long: "Dimanche" },
    ],
  },
  topContributors: {
    title: "Top contributions des employés",
    subtitle: "Classement par total $",
    empty: "Aucune contribution pour le moment.",
  },
  latestTransactions: {
    title: "Dernières Locations et Ventes",
    count: { one: "dernière opération", other: "dernières opérations" },
    empty: "Aucune opération pour le moment.",
  },
} as const
