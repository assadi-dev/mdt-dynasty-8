import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.dashboard.label,
    description: APP_PAGES.dashboard.description,
  })
}

// Le titre de la page est affiché par la topbar du shell (cf. layout).
export default function DashboardPage() {
  return <p className="text-lux-muted">Dashboard</p>
}
