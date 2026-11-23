"use client"

import { cn } from "cn"
import { CheckIcon, PlusIcon } from "lucide-react"
import { useId, useState } from "react"

import { ListError } from "@/components/shared/ListStates/list-states"
import { FormModalContent } from "@/components/shared/Modals/form-modal-content"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { GALLERY } from "@/constants/gallery"
import { MODAL } from "@/constants/modal"
import { useModalController } from "@/hooks/use-modal-controller"

import { useFetchGalleryOptions } from "../../hooks/use-fetch-gallery-options"
import type { GalleryDraft } from "../../types/gallery"

const text = GALLERY.addCategory

// La fenêtre « Ajouter une catégorie » (pas dessinée dans la maquette : elle ouvre le bouton « Ajouter une catégorie »).
// Les catégories de la galerie sont les catégories de biens : on choisit parmi celles qui n'y sont pas encore, et la
// catégorie rejoint la galerie en dernière position, vide et visible. `draft` est celui de l'ouverture ; la catégorie
// choisie est rendue par `onAdd` et posée par la page. Chaque choix affiche le nombre de biens en ligne de la catégorie.
export function AddCategoryModal({
  draft,
  onAdd,
}: {
  draft: GalleryDraft
  onAdd: (category: { id: string; name: string }) => void
}) {
  const { close } = useModalController()
  const { data, isPending, isError, refetch } = useFetchGalleryOptions()
  const [chosen, setChosen] = useState<string | null>(null)
  const listId = useId()

  const taken = new Set(draft.map(({ id }) => id))
  const available = (data?.categories ?? []).filter(({ id }) => !taken.has(id))
  const category = available.find(({ id }) => id === chosen)
  // Les biens en ligne de chaque catégorie de bien (`properties.category_id`) : les choix de la page contiennent déjà
  // tous les biens en ligne, pas de requête de plus.
  const counts = new Map<string, number>()
  for (const { categoryId } of data?.properties ?? []) {
    if (categoryId) counts.set(categoryId, (counts.get(categoryId) ?? 0) + 1)
  }

  return (
    <FormModalContent title={text.title} description={text.description}>
      <div className="max-h-[min(50vh,360px)] overflow-y-auto">
        {isPending ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-11 rounded-[10px]" />
            ))}
          </div>
        ) : isError ? (
          <ListError onRetry={() => void refetch()} />
        ) : available.length === 0 ? (
          <p className="rounded-[10px] border border-dashed border-foreground/20 px-3 py-8 text-center text-sm text-muted-foreground">
            {text.empty}
          </p>
        ) : (
          <div
            role="radiogroup"
            aria-label={text.listLabel}
            className="flex flex-col gap-2"
          >
            {available.map(({ id, name }) => {
              const isChosen = id === chosen
              const countId = `${listId}-${id}`
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={isChosen}
                  // Le nom du choix reste celui de la catégorie ; son nombre de biens le décrit.
                  aria-label={name}
                  aria-describedby={countId}
                  onClick={() => setChosen(id)}
                  className={cn(
                    "flex h-11 items-center justify-between gap-3 rounded-[10px] border px-3.5 text-left text-[13px] font-semibold transition-colors outline-none focus-visible:shadow-lux-focus",
                    isChosen
                      ? "border-primary-edge bg-tint/16 text-gold-soft"
                      : "border-foreground/12 bg-foreground/6 text-foreground hover:bg-foreground/10"
                  )}
                >
                  <span className="truncate">{name}</span>
                  <span className="flex shrink-0 items-center gap-2.5">
                    <span
                      id={countId}
                      className={cn(
                        "text-[11.5px] font-medium",
                        isChosen ? "text-gold-soft/80" : "text-muted-foreground"
                      )}
                    >
                      {text.propertyCount(counts.get(id) ?? 0)}
                    </span>
                    {isChosen ? (
                      <CheckIcon
                        aria-hidden="true"
                        className="size-4 shrink-0 text-gold"
                      />
                    ) : null}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-2.5">
        <Button type="button" variant="outline" onClick={close}>
          {MODAL.button.cancel}
        </Button>
        <Button
          type="button"
          disabled={!category}
          onClick={() => {
            if (!category) return
            onAdd(category)
            close()
          }}
          className="gap-2"
        >
          <PlusIcon aria-hidden="true" />
          {text.submit}
        </Button>
      </div>
    </FormModalContent>
  )
}
