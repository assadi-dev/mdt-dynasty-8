"use client"

import { Menu, PanelLeft } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { usePathname } from "next/navigation"

import {
  AnimatedSidebarTrigger,
  useAnimatedSidebar,
} from "@/components/ui/animated-sidebar"

import { useScrolled } from "../hooks/use-scrolled"
import { getPageTitle } from "../services/navigation"
import type { ShellUser } from "../types/navigation"
import { UserMenu } from "./user-menu"

// Topbar collante : transparente en haut de page, en verre dépoli dès qu'on défile.
// Mobile : bouton hamburger (ouvre la sidebar en tiroir) et avatar du compte à droite.
// Desktop : bouton de repli de la sidebar (⌘B / Ctrl+B).
export function DashboardTopbar({ user }: { user: ShellUser }) {
  const pathname = usePathname()
  const scrolled = useScrolled()
  const { isMobile, open } = useAnimatedSidebar()
  const title = getPageTitle(pathname)

  const triggerLabel = isMobile
    ? "Ouvrir le menu"
    : open
      ? "Replier le menu"
      : "Déplier le menu"

  return (
    <header
      data-scrolled={scrolled}
      className="sticky top-0 z-30 flex items-center gap-3 border-b border-transparent px-4 py-3 transition-[background-color,border-color,box-shadow,padding] duration-300 data-[scrolled=true]:border-lux-cream/12 data-[scrolled=true]:bg-lux-ink/85 data-[scrolled=true]:shadow-lux-nav data-[scrolled=true]:backdrop-blur-lux-lg md:px-7 md:py-5 md:data-[scrolled=true]:py-3"
    >
      <AnimatedSidebarTrigger
        aria-label={triggerLabel}
        className="size-10 rounded-full border border-lux-cream/12 bg-lux-surface-1 text-lux-cream transition-colors hover:bg-lux-surface-3 md:size-9 md:rounded-lg"
      >
        <Menu aria-hidden="true" className="size-[18px] md:hidden" />
        <PanelLeft aria-hidden="true" className="hidden size-4 md:block" />
      </AnimatedSidebarTrigger>
      <span
        aria-hidden="true"
        className="hidden h-5.5 w-px bg-lux-cream/12 md:block"
      />
      <AnimatePresence mode="wait" initial={false}>
        <motion.h1
          key={title}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16 }}
          className="min-w-0 truncate text-xl font-bold tracking-tight text-lux-cream md:text-[22px]"
        >
          {title}
        </motion.h1>
      </AnimatePresence>
      <div className="ml-auto md:hidden">
        <UserMenu user={user} variant="avatar" />
      </div>
    </header>
  )
}
