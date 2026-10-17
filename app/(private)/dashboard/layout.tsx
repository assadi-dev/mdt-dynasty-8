import { cookies } from "next/headers"

import { AccountsServicesImpl } from "@/features/accounts/services"
import { redirectNoAuth } from "@/lib/redirection"

import { DashboardShell } from "./components/dashboard-shell"
import { SIDEBAR_STATE_COOKIE } from "./services/navigation"
import type { ShellUser } from "./types/navigation"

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

  const user: ShellUser = {
    name: currentUser?.name ?? "",
    email: currentUser?.email ?? "",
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
