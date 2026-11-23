import {
  MonitorIcon,
  MoonIcon,
  PaletteIcon,
  SunIcon,
  type LucideIcon,
} from "lucide-react"

import type { ThemeChoice } from "@/constants/theme"

// L'icône de chaque choix de thème : celle du sélecteur des barres (`ThemeSelect`), de la liste de ses choix et du menu
// « Apparence » du compte (`ThemeMenuItem`).
export const THEME_ICONS: Record<ThemeChoice, LucideIcon> = {
  system: MonitorIcon,
  light: SunIcon,
  dark: MoonIcon,
  dynasty: PaletteIcon,
}
