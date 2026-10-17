import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.clients.label,
    description: APP_PAGES.clients.description,
  })
}

export default async function ClientsPage() {
  return <div>{APP_PAGES.clients.label}</div>
}
