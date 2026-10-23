import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.saleLocations.label,
    description: APP_PAGES.saleLocations.description,
  })
}

export default function SalesLocationsPage() {
  return <div>{APP_PAGES.saleLocations.label}</div>
}
