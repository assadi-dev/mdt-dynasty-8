"use client"

import {
  AnimatedSidebarInset,
  AnimatedSidebarProvider,
} from "@/components/ui/animated-sidebar"

import { persistSidebarState } from "../services/navigation"
import type { ShellUser } from "../types/navigation"
import { AppSidebar } from "./app-sidebar"
import { DashboardTopbar } from "./dashboard-topbar"
import { PageHeaderProvider } from "./page-header-provider"

type DashboardShellProps = {
  user: ShellUser
  // Relu du cookie par le layout : la sidebar s'affiche directement dans son dernier état.
  defaultOpen: boolean
  children: React.ReactNode
}

// Shell du back-office (maquette gdau6) : sidebar, topbar collante et contenu, dans le mode
// du compte (Ivoire en clair, lux en sombre : `Mon profil › Apparence`). Le tiroir mobile est
// rendu dans ce wrapper et hérite donc du mode.
export function DashboardShell({
  user,
  defaultOpen,
  children,
}: DashboardShellProps) {
  return (
    <AnimatedSidebarProvider
      defaultOpen={defaultOpen}
      onOpenChange={persistSidebarState}
    >
      <AppSidebar user={user} />
      <AnimatedSidebarInset>
        {/* La topbar lit l'en-tête que la page courante lui donne (`usePageHeader`). */}
        <PageHeaderProvider>
          <DashboardTopbar user={user} />
          <div className="flex flex-1 flex-col gap-5 px-4 pt-1 pb-7 md:px-7">
            {children}
          </div>
        </PageHeaderProvider>
      </AnimatedSidebarInset>
    </AnimatedSidebarProvider>
  )
}
