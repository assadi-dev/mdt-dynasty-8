import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { EmployeesServicesImpl } from "@/features/employees/services"
import { McpServicesImpl } from "@/features/mcp/services"
import { RolesServicesImpl } from "@/features/roles/services"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { ProfileCard } from "./components/profile-card"
import { ProfileTabs } from "./components/profile-tabs"
import { profileViewFactory } from "./services/profile-view"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.profile.label,
    description: APP_PAGES.profile.description,
  })
}

// Le titre et le fil d'Ariane sont affichés par la topbar du shell (cf. layout).
export default async function ProfilPage() {
  const currentUser = await AccountsServicesImpl.requireUser()
  const [account, profile, photoUrl] = await Promise.all([
    AccountsServicesImpl.getMyAccount(),
    EmployeesServicesImpl.getMyProfile(),
    EmployeesServicesImpl.getMyPhotoUrl(),
  ])
  const view = profileViewFactory({
    email: currentUser.email,
    account,
    profile,
  })

  const permissions = currentUser.role?.permissions ?? []

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)]">
      <ProfileCard
        name={currentUser.name}
        employeeId={currentUser.employeeId}
        photoUrl={photoUrl}
        roleName={currentUser.role?.name ?? null}
        memberSinceLabel={view.memberSinceLabel}
        tiles={view.tiles}
      />
      <ProfileTabs
        userId={currentUser.id}
        currentEmail={currentUser.email}
        profile={profile}
        profileUpdatedLabel={view.profileUpdatedLabel}
        passwordAgeLabel={view.passwordAgeLabel}
        isAdmin={currentUser.role?.kind === "system"}
        canReadActivities={RolesServicesImpl.hasPermission(
          permissions,
          "audit-log:read"
        )}
        canReadMcp={RolesServicesImpl.hasPermission(permissions, "mcp:read")}
        canWriteMcp={
          RolesServicesImpl.hasPermission(permissions, "mcp:write") &&
          RolesServicesImpl.hasPermission(permissions, "transaction:update")
        }
        mcpUrl={McpServicesImpl.endpointUrl()}
      />
    </div>
  )
}
