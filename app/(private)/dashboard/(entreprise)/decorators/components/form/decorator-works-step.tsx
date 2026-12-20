"use client"

import { BO_PHOTO_DROPZONE } from "@/components/shared/Inputs/bo-field"
import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { Button } from "@/components/ui/button"
import { DECORATOR } from "@/constants/decorator"
import { cn } from "@/lib/utils"

import type { DecoratorFormWorks } from "../../hooks/use-decorator-form-works"
import { DecoratorWorksUploader } from "./decorator-works-uploader"

// La zone de dépôt et les vignettes sont plus petites que dans « Gérer les images » : la fenêtre du formulaire est plus
// étroite et plus basse.
const STEP_CLASSES = {
  ...BO_PHOTO_DROPZONE,
  dropzone: cn(BO_PHOTO_DROPZONE.dropzone, "h-[124px] gap-1 p-3"),
  grid: "content-start grid-cols-3 sm:grid-cols-4",
  // Sous `sm`, la vignette fait moins de 100 px : la pastille « Affiche » se resserre, sinon elle pousse la croix dehors.
  coverPill: cn(
    BO_PHOTO_DROPZONE.coverPill,
    "max-sm:gap-0.5 max-sm:px-1.5 max-sm:text-[9px]"
  ),
}

// Étape 4 du formulaire : les réalisations, facultatives. En modification, la liste enregistrée se charge d'abord.
export function DecoratorWorksStep({ works }: { works: DecoratorFormWorks }) {
  const T = DECORATOR.form.works

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-[13.5px] font-semibold text-foreground">
          {T.title}
        </h3>
        <span className="rounded-full border border-foreground/12 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
          {T.optional}
        </span>
        <span className="text-xs text-muted-foreground">{T.hint}</span>
      </div>
      {works.isReady ? (
        <DecoratorWorksUploader
          value={works.photos}
          onChange={works.setPhotos}
          pageRows={1}
          classNames={STEP_CLASSES}
        />
      ) : works.error ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 py-8 text-center"
        >
          <p className="text-sm text-fg-2">{DECORATOR.works.error}</p>
          <Button type="button" variant="outline" onClick={works.retry}>
            {DECORATOR.works.retry}
          </Button>
        </div>
      ) : (
        <div
          role="status"
          aria-label={DECORATOR.works.loading}
          className="grid place-items-center py-12"
        >
          <LoaderSpinner />
        </div>
      )}
    </div>
  )
}
