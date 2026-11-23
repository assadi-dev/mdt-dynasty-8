"use client"

import { PaletteIcon } from "lucide-react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { THEME_OPTIONS, type ThemeChoice } from "@/constants/theme"
import { useThemePreference } from "@/hooks/use-theme-preference"
import { SectionCard } from "../section-card"

const HINTS: Record<ThemeChoice, string> = {
  system: "Suit le réglage de votre appareil.",
  light: "Fond clair en toute circonstance.",
  dark: "Fond sombre en toute circonstance.",
  dynasty: "Ivoire, vert et jaune : le thème de Dynasty 8, celui par défaut.",
}

export function ThemeCard() {
  const { theme, isReady, setTheme } = useThemePreference()

  return (
    <SectionCard
      icon={PaletteIcon}
      title="Apparence"
      description="Le thème de l'interface, enregistré sur cet appareil."
    >
      <div className="flex flex-col gap-2">
        <span
          id="theme-label"
          className="text-sm font-medium text-fg-2"
        >
          Thème
        </span>
        <Select
          items={THEME_OPTIONS}
          value={theme}
          onValueChange={(value) => value && setTheme(value)}
          disabled={!isReady}
        >
          <SelectTrigger
            aria-labelledby="theme-label"
            className="h-11 w-full rounded-md border-foreground/12 bg-card px-3.5 text-foreground hover:bg-surface-warm dark:bg-card dark:hover:bg-surface-warm"
          >
            <SelectValue placeholder="" />
          </SelectTrigger>
          <SelectContent
            alignItemWithTrigger={false}
            align="start"
            className="ring-foreground/12"
          >
            {THEME_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="min-h-4 text-xs text-meta">
          {theme ? HINTS[theme] : null}
        </p>
      </div>
    </SectionCard>
  )
}
