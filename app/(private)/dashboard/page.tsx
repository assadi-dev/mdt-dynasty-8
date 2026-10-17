import type { Metadata } from "next"

import { generateTitleMetadata } from "@/lib/page-metadata"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: "Tableau de bord",
  })
}

// Le titre de la page est affiché par la topbar du shell (cf. layout).
export default function DashboardPage() {
  return <p className="text-lux-muted">Dashboard</p>
}
