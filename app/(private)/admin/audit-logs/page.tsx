import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"
import { Metadata } from "next"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.audit.label,
    description: APP_PAGES.audit.description,
  })
}

export default async function AuditLogsPage() {
  return (
    <div>
      <h1>Audit Logs Page</h1>
    </div>
  )
}
