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
  revenueByZone: {
    title: "Chiffre d'affaires en $",
    month: "Mois affiché",
    note: "Part de chaque zone dans le CA du mois",
    empty: "Aucun chiffre d'affaires ce mois-ci.",
  },
} as const
