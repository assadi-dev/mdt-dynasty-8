import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { EmployeesPageClient } from "./components/employees-page-client"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.employees.label,
    description: APP_PAGES.employees.description,
  })
}

// Le titre et le fil d'Ariane sont affichés par la topbar du shell (cf. layout). Les données se
// chargent côté navigateur (route API + TanStack Query) ; l'API vérifie `employee:read`.
export default function EmployeesPage() {
  return <EmployeesPageClient />
}
