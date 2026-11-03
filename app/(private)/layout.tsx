import type { Metadata } from "next"
import { cookies } from "next/headers"

import { AccountsServicesImpl } from "@/features/accounts/services"
import { EmployeesServicesImpl } from "@/features/employees/services"
import { redirectNoAuth } from "@/lib/redirection"
import { ShellUser } from "@/components/shared/DashboardLayout/types/navigation"
import { DashboardShell } from "@/components/shared/DashboardLayout/components/dashboard-shell"
import { SIDEBAR_STATE_COOKIE } from "@/components/shared/DashboardLayout/services/navigation"
import { NO_INDEX_METADATA } from "@/lib/no-index-metadata"

// Pages connectées : jamais indexées (cf. `app/robots.ts`).
export function generateMetadata(): Metadata {
  return NO_INDEX_METADATA
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await redirectNoAuth()
  const [currentUser, cookieStore] = await Promise.all([
    AccountsServicesImpl.getCurrentUser(),
    cookies(),
  ])

  // La photo de la fiche (`photoId` renseigné), `null` sans photo : l'avatar affiche alors les initiales.
  // `user.image` n'est pas utilisé. Un compte suspendu ou archivé n'a plus de session valable (`currentUser`
  // nul) : rien à lire.
  const photoUrl = currentUser
    ? await EmployeesServicesImpl.getMyPhotoUrl()
    : null

  const user: ShellUser = {
    name: currentUser?.name ?? "",
    email: currentUser?.email ?? "",
    photoUrl,
    roleName: currentUser?.role?.name ?? null,
    permissions: currentUser?.role?.permissions ?? [],
  }

  return (
    <DashboardShell
      user={user}
      defaultOpen={cookieStore.get(SIDEBAR_STATE_COOKIE)?.value !== "false"}
    >
      {children}
    </DashboardShell>
  )
}
