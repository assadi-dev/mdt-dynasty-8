"use client"

import { Select as SelectPrimitive } from "@base-ui/react/select"
import { cn } from "cn"
import {
  HouseIcon,
  MonitorIcon,
  MoonIcon,
  SunIcon,
  SunMoonIcon,
  type LucideIcon,
} from "lucide-react"

import { Select, SelectContent, SelectItem } from "@/components/ui/select"
import { THEME, THEME_OPTIONS, type ThemeChoice } from "@/constants/theme"
import { useThemePreference } from "@/hooks/use-theme-preference"

const ICONS: Record<ThemeChoice, LucideIcon> = {
  system: MonitorIcon,
  light: SunIcon,
  dark: MoonIcon,
  dynasty: HouseIcon,
}

// Le sélecteur de thème d'une barre (Système, Clair, Sombre, Dynasty) : un bouton rond à l'icône seule, qui montre le thème
// choisi, et dont la liste s'ouvre dessous. Même choix que « Mon profil › Apparence » (`useThemePreference` :
// `next-themes` garde le thème dans le navigateur, cet appareil seulement).
//
// La liste s'ouvre dans un portail, hors de la barre : elle suit le mode de la page, jamais celui d'un îlot encre.
// `className` règle le bouton (la navbar du catalogue, un îlot encre, le veut doré).
//
// Avant l'hydratation le thème est inconnu (le stockage local diffère du rendu serveur) : le bouton montre une
// icône neutre et reste grisé, il ne saute pas au chargement.
export function ThemeSelect({
  className,
  align = "end",
}: {
  className?: string
  align?: "start" | "center" | "end"
}) {
  const { theme, isReady, setTheme } = useThemePreference()
  const Icon = theme ? ICONS[theme] : SunMoonIcon

  return (
    <Select
      items={THEME_OPTIONS}
      value={theme}
      onValueChange={(value) => value && setTheme(value)}
      disabled={!isReady}
    >
      <SelectPrimitive.Trigger
        aria-label={THEME.selectLabel}
        className={cn(
          "inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors outline-none hover:bg-foreground/8 focus-visible:shadow-lux-focus disabled:cursor-default disabled:opacity-60",
          className
        )}
      >
        <Icon aria-hidden className="size-4" />
      </SelectPrimitive.Trigger>
      <SelectContent align={align} alignItemWithTrigger={false}>
        {THEME_OPTIONS.map((option) => {
          const OptionIcon = ICONS[option.value]
          return (
            <SelectItem key={option.value} value={option.value}>
              <span className="flex items-center gap-2">
                <OptionIcon
                  aria-hidden
                  className="size-4 shrink-0 text-muted-foreground"
                />
                {option.label}
              </span>
            </SelectItem>
          )
        })}
      </SelectContent>
    </Select>
  )
}
