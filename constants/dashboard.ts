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
    since: "depuis le",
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
