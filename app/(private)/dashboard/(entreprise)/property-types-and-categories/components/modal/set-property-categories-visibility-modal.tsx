"use client"

import { EyeIcon } from "lucide-react"
import { useId, useState } from "react"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { Switch } from "@/components/ui/switch"
import { PROPERTY_CATEGORY } from "@/constants/property-category"
import type { PropertyCategory } from "@/features/property-categories/dto/schema"
import { cn } from "@/lib/utils"

import { usePropertyCategoryMutation } from "../../hooks/use-property-category-mutation"

// Au-delà, la liste des noms se résume en « + N autres ».
const LISTED_NAMES = 5

// Contenu de la fenêtre de l'action groupée « Visible », à ouvrir avec `useModalController().open()`. Un
// interrupteur **Oui / Non** (« Oui » au départ) dit si les catégories cochées figurent dans le catalogue ;
// « Appliquer » l'envoie en une requête (`POST /property-categories/visibility`) pour toutes. `onDone` vide la
// sélection de la page. Le toast part de la mutation ; `mutateAsync` lève en cas d'échec, la fenêtre reste alors
// ouverte.
export function SetPropertyCategoriesVisibilityModal({
  categories,
  onDone,
}: {
  categories: PropertyCategory[]
  onDone?: () => void
}) {
  const { setVisibilityMany } = usePropertyCategoryMutation()
  const [isVisible, setIsVisible] = useState(true)
  const switchId = useId()
  const hintId = `${switchId}-hint`
  const many = categories.length > 1
  const listed = categories.slice(0, LISTED_NAMES)
  const hidden = categories.length - listed.length
  const texts = PROPERTY_CATEGORY.visibilityDialog

  async function confirm() {
    await setVisibilityMany.mutateAsync({
      ids: categories.map((category) => category.id),
      isVisible,
    })
    onDone?.()
  }

  return (
    <ConfirmModalContent
      icon={EyeIcon}
      title={texts.title}
      description={many ? texts.descriptionMany : texts.description}
      confirmLabel={PROPERTY_CATEGORY.button.applyVisibility}
      pendingLabel={PROPERTY_CATEGORY.button.applying}
      onConfirm={confirm}
    >
      <ul className="flex flex-col gap-1 rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm text-lux-text-soft">
        {listed.map((category) => (
          <li key={category.id}>{category.name}</li>
        ))}
        {hidden > 0 ? (
          <li className="text-lux-text-dim">
            + {hidden} {texts.others}
          </li>
        ) : null}
      </ul>

      <label
        htmlFor={switchId}
        className="flex cursor-pointer items-center justify-between gap-4 rounded-md border border-lux-cream/12 bg-lux-surface-1 p-3.5"
      >
        <span className="flex flex-col gap-1">
          <span className="text-sm font-medium text-lux-cream">
            {texts.switchLabel}
          </span>
          <span id={hintId} className="text-xs text-lux-text-dim">
            {isVisible
              ? many
                ? texts.hintYesMany
                : texts.hintYes
              : many
                ? texts.hintNoMany
                : texts.hintNo}
          </span>
        </span>
        {/* Le mot s'écrit à côté de l'interrupteur : l'état ne repose pas sur la couleur seule. */}
        <span className="flex shrink-0 items-center gap-3">
          <span
            aria-hidden="true"
            className={cn(
              "w-8 text-right text-sm font-semibold",
              isVisible ? "text-lux-gold" : "text-lux-muted"
            )}
          >
            {isVisible ? texts.yes : texts.no}
          </span>
          <Switch
            id={switchId}
            aria-label={texts.switchLabel}
            aria-describedby={hintId}
            checked={isVisible}
            onCheckedChange={setIsVisible}
          />
        </span>
      </label>
    </ConfirmModalContent>
  )
}
