"use client"

import { cn } from "cn"
import { ExternalLink, Globe, X } from "lucide-react"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { Fragment, useState } from "react"

import {
  AnimatedSidebar,
  AnimatedSidebarClose,
  AnimatedSidebarContent,
  AnimatedSidebarFooter,
  AnimatedSidebarHeader,
  AnimatedSidebarMenu,
  AnimatedSidebarMenuButton,
  AnimatedSidebarMenuItem,
  AnimatedSidebarMenuSub,
  AnimatedSidebarMenuSubButton,
  AnimatedSidebarMenuSubItem,
} from "@/components/ui/animated-sidebar"
import { ROUTES } from "@/lib/routes"

import {
  filterNavSections,
  findActiveGroup,
  isActiveHref,
  isNavGroup,
  NAV_SECTIONS,
} from "../services/navigation"
import type { ShellUser } from "../types/navigation"
import { UserMenu } from "./user-menu"

// Mesures de la maquette : items de 36 px, texte 13,5 px, sous-items 12,5 px avec un rail
// de 2×14 px aligné sur le libellé du parent.
const ITEM_CLASS = "text-[13.5px]"
const SUB_ITEM_CLASS = "min-h-[31px] gap-1.5 rounded-md pl-[30px] text-[12.5px]"

export function AppSidebar({ user }: { user: ShellUser }) {
  const pathname = usePathname()
  const sections = filterNavSections(NAV_SECTIONS, user.permissions)
  const activeGroup = findActiveGroup(sections, pathname)

  // Un seul groupe ouvert à la fois ; changer de page rouvre le groupe de la page.
  const [openGroup, setOpenGroup] = useState(activeGroup)
  const [trackedPathname, setTrackedPathname] = useState(pathname)
  if (trackedPathname !== pathname) {
    setTrackedPathname(pathname)
    if (activeGroup) setOpenGroup(activeGroup)
  }

  return (
    <AnimatedSidebar ariaLabel="Navigation du back-office" collapsible="icon">
      <AnimatedSidebarHeader className="gap-0 px-3 pt-5 pb-0">
        <div className="flex h-12 items-center gap-2.5 px-1.5 pb-3.5">
          <Image
            src="/logo.png"
            alt=""
            width={755}
            height={390}
            className="size-8 shrink-0 object-contain [filter:invert(1)_hue-rotate(180deg)] dark:filter-none dynasty:filter-none"
          />
          <span className="truncate text-[15px] font-extrabold tracking-[0.5px] group-data-[state=collapsed]/sidebar:hidden">
            DYNASTY 8
          </span>
          <AnimatedSidebarClose className="ml-auto size-9 rounded-lg text-muted-foreground hover:bg-sidebar-foreground/8 md:hidden">
            <X aria-hidden="true" className="size-4" />
          </AnimatedSidebarClose>
        </div>
        <UserMenu user={user} variant="card" />
      </AnimatedSidebarHeader>

      <AnimatedSidebarContent className="gap-1.5 px-3 pt-4">
        {sections.map((section, index) => (
          <Fragment key={index}>
            {index > 0 ? (
              <div
                role="separator"
                className="h-px shrink-0 bg-sidebar-border"
              />
            ) : null}
            <AnimatedSidebarMenu className="gap-1.5">
              {section.map((item) => {
                const Icon = item.icon
                const icon = <Icon className="size-4" />

                if (!isNavGroup(item)) {
                  return (
                    <AnimatedSidebarMenuItem key={item.label}>
                      <AnimatedSidebarMenuButton
                        href={item.href}
                        icon={icon}
                        isActive={isActiveHref(pathname, item.href)}
                        className={ITEM_CLASS}
                      >
                        {item.label}
                      </AnimatedSidebarMenuButton>
                    </AnimatedSidebarMenuItem>
                  )
                }

                const open = openGroup === item.label
                return (
                  <AnimatedSidebarMenuItem key={item.label}>
                    <AnimatedSidebarMenuButton
                      icon={icon}
                      isActive={activeGroup === item.label}
                      ariaExpanded={open}
                      onSelect={() =>
                        setOpenGroup((current) =>
                          current === item.label ? null : item.label
                        )
                      }
                      className={ITEM_CLASS}
                    >
                      {item.label}
                    </AnimatedSidebarMenuButton>
                    <AnimatedSidebarMenuSub
                      open={open}
                      className="mt-1.5 ml-0 gap-1.5 border-l-0 pl-0"
                    >
                      {item.children.map((child) => {
                        const active = isActiveHref(pathname, child.href)
                        return (
                          <AnimatedSidebarMenuSubItem key={child.href}>
                            <AnimatedSidebarMenuSubButton
                              href={child.href}
                              isActive={active}
                              icon={
                                <span
                                  className={cn(
                                    "h-3.5 w-0.5 rounded-full transition-colors",
                                    active
                                      ? "bg-sidebar-primary"
                                      : "bg-sidebar-border"
                                  )}
                                />
                              }
                              className={SUB_ITEM_CLASS}
                            >
                              {child.label}
                            </AnimatedSidebarMenuSubButton>
                          </AnimatedSidebarMenuSubItem>
                        )
                      })}
                    </AnimatedSidebarMenuSub>
                  </AnimatedSidebarMenuItem>
                )
              })}
            </AnimatedSidebarMenu>
          </Fragment>
        ))}
      </AnimatedSidebarContent>

      <AnimatedSidebarFooter className="border-t-0 px-3 pt-2 pb-4">
        <AnimatedSidebarMenu>
          <AnimatedSidebarMenuItem>
            <AnimatedSidebarMenuButton
              href={ROUTES.catalog}
              icon={<Globe className="size-4" />}
              badge={<ExternalLink aria-hidden="true" className="size-3.5" />}
              className={ITEM_CLASS}
            >
              Site du catalogue
            </AnimatedSidebarMenuButton>
          </AnimatedSidebarMenuItem>
        </AnimatedSidebarMenu>
      </AnimatedSidebarFooter>
    </AnimatedSidebar>
  )
}
