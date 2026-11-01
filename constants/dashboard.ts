// Textes du tableau de bord (`app/(private)/dashboard/`).
export const DASHBOARD = {
  kpis: {
    label: "Indicateurs du mois",
    revenue: "Revenu Total",
    rentals: "Locations",
    sales: "Ventes",
    clients: "Total Clients",
    week: "Semaine",
    thisMonth: "ce mois",
    since: "depuis le",
  },
  revenueByTransactionType: {
    title: "Chiffre d'affaires en $",
    modes: {
      label: "Mode de commercialisation",
      rental: "Locations",
      sale: "Ventes",
    },
    note: "Part de chaque type de transaction dans le CA du mois",
    empty: "Aucun chiffre d'affaires ce mois-ci.",
  },
} as const
