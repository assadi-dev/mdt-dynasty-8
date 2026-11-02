import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"
import { Metadata } from "next"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.manageCatalog.label,
    description: APP_PAGES.manageCatalog.description,
  })
}

export default function ManageCatalogPage() {
  return <div>{APP_PAGES.manageCatalog.label}</div>
}
