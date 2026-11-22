import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { AuditLogsPageClient } from "./components/audit-logs-page-client"
import { getAuditLogAbilities } from "./services/audit-logs.abilities"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.audit.label,
    description: APP_PAGES.audit.description,
  })
}

// Le titre et le fil d'Ariane sont affichés par la topbar du shell (cf. layout). Les données se chargent côté navigateur (routes API +
// TanStack Query) ; l'API vérifie `audit-log:read-all`. La page ne calcule que ce que l'utilisateur peut faire, pour masquer ce qui lui
// est refusé (le filtre « À restaurer », réservé au rôle système).
export default async function AuditLogsPage() {
  return <AuditLogsPageClient abilities={await getAuditLogAbilities()} />
}
