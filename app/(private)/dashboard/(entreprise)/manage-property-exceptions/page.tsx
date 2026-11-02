import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"
import { Metadata } from "next"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.managePropertyExceptions.label,
    description: APP_PAGES.managePropertyExceptions.description,
  })
}

export default function ManagePropertyExceptionsPage() {
  return <div>{APP_PAGES.managePropertyExceptions.label}</div>
}
