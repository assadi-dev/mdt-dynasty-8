"use client"

import { cn } from "cn"
import { ChevronDown, UserRound } from "lucide-react"
import { useRouter } from "next/navigation"

import { PersonAvatar } from "@/components/shared/Avatars/person-avatar"
import { SignOutButton } from "@/components/shared/Auth/sign-out-button"
import { ThemeMenuItem } from "@/components/shared/ThemeSelect/theme-menu-item"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { showUserInitials } from "@/lib/user-session"

import { PROFILE_LINK } from "../services/navigation"
import type { ShellUser } from "../types/navigation"

type UserMenuProps = {
  user: ShellUser
  // `card` : carte de la sidebar (User Card de la maquette) ; `avatar` : topbar mobile.
  variant: "card" | "avatar"
}

export function UserMenu({ user, variant }: UserMenuProps) {
  const router = useRouter()
  const initials = showUserInitials(user.name)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Menu du compte"
        className={cn(
          "outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
          variant === "card"
            ? "flex w-full items-center gap-2.5 rounded-[10px] bg-background p-2.5 text-left transition-colors group-data-[state=collapsed]/sidebar:bg-transparent group-data-[state=collapsed]/sidebar:p-1 hover:bg-deep data-popup-open:ring-1 data-popup-open:ring-ring/40 dynasty:bg-tint/30 dynasty:group-data-[state=collapsed]/sidebar:bg-transparent dynasty:hover:bg-tint/40"
            : "rounded-full"
        )}
      >
        {/* La photo de la fiche de l'employé dans son cadre or, ses initiales à défaut (`PersonAvatar`). */}
        <PersonAvatar
          src={user.photoUrl}
          initials={initials}
          className={variant === "card" ? "size-9" : "size-10"}
          fallbackClassName={cn(
            "bg-primary text-primary-foreground",
            variant === "card" ? "text-xs" : "text-[13px]"
          )}
        />
        {variant === "card" ? (
          <>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5 group-data-[state=collapsed]/sidebar:hidden">
              <span className="truncate text-[13px] font-semibold text-foreground">
                {user.name}
              </span>
              <span className="truncate text-[11.5px] text-muted-foreground">
                {user.roleName ?? "Sans rôle"}
              </span>
            </span>
            <ChevronDown
              aria-hidden="true"
              className="size-3.5 shrink-0 text-muted-foreground group-data-[state=collapsed]/sidebar:hidden"
            />
          </>
        ) : null}
      </DropdownMenuTrigger>
      {/* Le menu est rendu hors du shell (portail) : il reprend lui-même le thème lux. */}
      <DropdownMenuContent
        align="start"
        sideOffset={6}
        className="w-56 ring-foreground/12"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate">
            {user.email}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuItem onClick={() => router.push(PROFILE_LINK.href)}>
          <UserRound aria-hidden="true" />
          {PROFILE_LINK.label}
        </DropdownMenuItem>
        <ThemeMenuItem />
        <DropdownMenuSeparator />
        <SignOutButton as="menu-item" />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
