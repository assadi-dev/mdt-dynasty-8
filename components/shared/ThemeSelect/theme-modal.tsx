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
// thèmes (Système, Clair, Sombre, Dynasty), puis « Appliquer » (pleine largeur), qui change le thème et ferme la fenêtre. Le choix n'est appliqué qu'au clic : la liste ne change rien à la page tant qu'on n'a pas
// confirmé. Même choix, même stockage (`next-themes`, cet appareil seulement) que « Mon profil › Apparence » et que le
// sélecteur des barres (`ThemeSelect`).
export function ThemeModal() {
  const { close } = useModalController()
  const { theme, setTheme } = useThemePreference()
  const form = useForm<ThemeFormValues>({
    defaultValues: { theme: theme ?? DEFAULT_THEME },
  })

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
        <SelectField
          control={form.control}
          name="theme"
          label={THEME.modal.label}
          options={[...THEME_OPTIONS]}
          {...LUX_SELECT}
        />

        <Button type="submit" className="h-10 w-full rounded-md font-semibold">
          <CheckIcon />
          {THEME.modal.apply}
        </Button>
      </form>
    </FormModalContent>
  )
}
