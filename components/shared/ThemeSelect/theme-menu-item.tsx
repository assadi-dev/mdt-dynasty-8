"use client"

import { SunMoonIcon } from "lucide-react"

import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { THEME } from "@/constants/theme"
import { useModalController } from "@/hooks/use-modal-controller"
import { useThemePreference } from "@/hooks/use-theme-preference"

import { ThemeModal } from "./theme-modal"
import { THEME_ICONS } from "./theme-icons"

// L'entrée « Apparence » du menu du compte : l'icône montre le thème choisi (une icône neutre avant l'hydratation,
// quand le thème est encore inconnu) ; un clic ouvre la fenêtre qui propose les thèmes (`ThemeModal`). À poser dans un
// `DropdownMenuContent`, sous un `ModalProvider`.
export function ThemeMenuItem() {
  const { open } = useModalController()
  const { theme } = useThemePreference()
  const Icon = theme ? THEME_ICONS[theme] : SunMoonIcon

  return (
    <DropdownMenuItem onClick={() => open({ components: <ThemeModal /> })}>
      <Icon aria-hidden="true" />
      {THEME.menu}
    </DropdownMenuItem>
  )
}
