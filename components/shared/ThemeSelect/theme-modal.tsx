"use client"

import { CheckIcon, PaletteIcon } from "lucide-react"
import { useForm } from "react-hook-form"

import { LUX_SELECT } from "@/components/shared/Inputs/lux-field"
import { SelectField } from "@/components/shared/Inputs/select-field"
import { FormModalContent } from "@/components/shared/Modals/form-modal-content"
import { Button } from "@/components/ui/button"
import {
  DEFAULT_THEME,
  THEME,
  THEME_OPTIONS,
  type ThemeChoice,
} from "@/constants/theme"
import { useModalController } from "@/hooks/use-modal-controller"
import { useThemePreference } from "@/hooks/use-theme-preference"

type ThemeFormValues = { theme: ThemeChoice }

// Contenu de la fenêtre « Apparence » du menu du compte, à passer à `useModalController().open()` : la liste des
// thèmes (Système, Clair, Sombre, Dynasty), une phrase sur celui qui est choisi, puis « Appliquer », qui change le thème
// et ferme la fenêtre. Le choix n'est appliqué qu'au clic : la liste ne change rien à la page tant qu'on n'a pas
// confirmé. Même choix, même stockage (`next-themes`, cet appareil seulement) que « Mon profil › Apparence » et que le
// sélecteur des barres (`ThemeSelect`).
export function ThemeModal() {
  const { close } = useModalController()
  const { theme, setTheme } = useThemePreference()
  const form = useForm<ThemeFormValues>({
    defaultValues: { theme: theme ?? DEFAULT_THEME },
  })
  const chosen = form.watch("theme")

  return (
    <FormModalContent
      icon={PaletteIcon}
      title={THEME.modal.title}
      description={THEME.modal.description}
    >
      <form
        noValidate
        onSubmit={form.handleSubmit((values) => {
          setTheme(values.theme)
          close()
        })}
        className="flex flex-col gap-5"
      >
        <div className="flex flex-col gap-2">
          <SelectField
            control={form.control}
            name="theme"
            label={THEME.modal.label}
            options={[...THEME_OPTIONS]}
            {...LUX_SELECT}
          />
          <p className="min-h-4 text-xs text-meta">{THEME.hints[chosen]}</p>
        </div>

        <div className="flex sm:justify-end">
          <Button type="submit" className="h-10 rounded-md px-5 font-semibold">
            <CheckIcon />
            {THEME.modal.apply}
          </Button>
        </div>
      </form>
    </FormModalContent>
  )
}
