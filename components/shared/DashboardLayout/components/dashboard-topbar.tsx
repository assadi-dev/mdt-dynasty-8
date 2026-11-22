"use client"

import { Menu, PanelLeft } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { usePathname } from "next/navigation"
import { useContext } from "react"

import { Breadcrumb } from "@/components/shared/Breadcrumb/breadcrumb"
import {
  AnimatedSidebarTrigger,
  useAnimatedSidebar,
} from "@/components/ui/animated-sidebar"

import { useScrolled } from "../hooks/use-scrolled"
import { getBreadcrumb, getPageTitle } from "../services/navigation"
import type { ShellUser } from "../types/navigation"
import { pageHeaderContext } from "./page-header-provider"
import { UserMenu } from "./user-menu"

// Topbar collante : transparente en haut de page, en verre dépoli dès qu'on défile.
// Mobile : avatar du compte à gauche, hamburger à droite (ouvre la sidebar en tiroir).
// Desktop : bouton de repli de la sidebar à gauche (⌘B / Ctrl+B), pas d'avatar.
export function DashboardTopbar({ user }: { user: ShellUser }) {
  const pathname = usePathname()
  const scrolled = useScrolled()
  const { isMobile, open } = useAnimatedSidebar()
  // Une page dont le titre dépend d'une donnée (`usePageHeader`) remplace celui de la route.
  const header = useContext(pageHeaderContext)?.header ?? null
  const breadcrumb = getBreadcrumb(pathname, header)
  const title = getPageTitle(pathname, header)

  const triggerLabel = isMobile
    ? "Ouvrir le menu"
    : open
      ? "Replier le menu"
      : "Déplier le menu"

  return (
    <header
      data-scrolled={scrolled}
      className="sticky top-0 z-30 flex items-center gap-3 border-b border-transparent px-4 py-3 transition-[background-color,border-color,box-shadow,padding] duration-300 data-[scrolled=true]:border-foreground/12 data-[scrolled=true]:bg-background/85 data-[scrolled=true]:shadow-lux-nav data-[scrolled=true]:backdrop-blur-lux-lg md:min-h-24 md:px-7 md:py-5 md:data-[scrolled=true]:py-3"
    >
      <div className="md:hidden">
        <UserMenu user={user} variant="avatar" />
      </div>
      <AnimatedSidebarTrigger
        aria-label={triggerLabel}
        className="order-last ml-auto size-10 rounded-full border border-foreground/12 bg-card text-foreground transition-colors hover:bg-surface-warm md:order-0 md:ml-0 md:size-9 md:rounded-lg"
      >
        <Menu aria-hidden="true" className="size-[18px] md:hidden" />
        <PanelLeft aria-hidden="true" className="hidden size-4 md:block" />
      </AnimatedSidebarTrigger>
      <span
        aria-hidden="true"
        className="hidden h-5.5 w-px bg-foreground/12 md:block"
      />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={breadcrumb.map((item) => item.label).join("/")}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16 }}
          className="flex min-w-0 flex-col gap-0.5"
        >
          {/* Sur le tableau de bord, le fil d'Ariane répéterait le titre. */}
          {breadcrumb.length > 1 ? <Breadcrumb items={breadcrumb} /> : null}
          <h1 className="truncate text-xl font-bold tracking-tight text-foreground md:text-[22px]">
            {title}
          </h1>
          {header?.subtitle ? (
            <p className="truncate text-xs text-muted-foreground md:text-[12.5px]">
              {header.subtitle}
            </p>
          ) : null}
        </motion.div>
      </AnimatePresence>
    </header>
  )
}
