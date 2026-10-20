import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"
import { Metadata } from "next"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.employees.label,
    description: APP_PAGES.employees.description,
  })
}

export default async function EmployeesPage() {
  return <div>{APP_PAGES.employees.label}</div>
}
