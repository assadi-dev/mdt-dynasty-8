"use client"

import { LogOut } from "lucide-react"

import { Button } from "@/components/ui/button"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { useSignOut } from "@/hooks/use-sign-out"

type SignOutButtonProps = {
  // `button` : bouton autonome ; `menu-item` : entrée d'un `DropdownMenuContent`.
  as?: "button" | "menu-item"
  className?: string
}

export function SignOutButton({ as = "button", className }: SignOutButtonProps) {
  const { signOut, isSigningOut } = useSignOut()
  const content = (
    <>
      <LogOut aria-hidden="true" />
      Se déconnecter
    </>
  )

  if (as === "menu-item") {
    return (
      <DropdownMenuItem
        variant="destructive"
        disabled={isSigningOut}
        onClick={signOut}
        className={className}
      >
        {content}
      </DropdownMenuItem>
    )
  }

  return (
    <Button
      variant="destructive"
      disabled={isSigningOut}
      onClick={signOut}
      className={className}
    >
      {content}
    </Button>
  )
}
