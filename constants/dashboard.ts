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
} as const
