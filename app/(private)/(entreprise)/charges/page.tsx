import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.charges.label,
    description: APP_PAGES.charges.description,
  })
}

export default function ChargesPage() {
  return (
    <div>
      <h1>{APP_PAGES.charges.label}</h1>
    </div>
  )
}
