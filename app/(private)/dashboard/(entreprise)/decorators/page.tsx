import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.manageDecorators.label,
    description: APP_PAGES.manageDecorators.description,
  })
}

export default async function ManageDecoratorsPage() {
  return (
    <main>
      <h1>{APP_PAGES.manageDecorators.label}</h1>
    </main>
  )
}
