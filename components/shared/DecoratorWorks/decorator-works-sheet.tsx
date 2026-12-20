"use client"

import { ArrowLeftIcon, ImagePlusIcon, XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { DECORATOR } from "@/constants/decorator"
import { MODAL } from "@/constants/modal"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { DecoratorWorksHero } from "./decorator-works-hero"
import { DecoratorWorksMosaic } from "./decorator-works-mosaic"
import type { WorkImage, WorksProfile } from "./types"

// Les boutons posés sur l'image : des îlots encre (`dark`), lisibles sur toute image.
const OVER_IMAGE =
  "dark absolute top-3.5 z-10 grid size-[34px] cursor-pointer place-items-center rounded-full border border-foreground/22 bg-background/55 text-foreground backdrop-blur-sm outline-none focus-visible:shadow-lux-focus"

// La fiche « affiche de film » d'un décorateur : son affiche, puis ses réalisations en mosaïque. Elle suit le thème et
// se pose dans la fenêtre de `useModalController` (`WORKS_WINDOW_CLASS`). Sans `onManage`, elle est en lecture seule
// (catalogue public) ; `back` ajoute la flèche qui ramène à la fenêtre d'où l'on vient.
export function DecoratorWorksSheet({
  profile,
  works,
  expectedCount,
  error,
  onRetry,
  onManage,
  back,
}: {
  profile: WorksProfile
  // `undefined` tant que la lecture n'a pas répondu.
  works?: WorkImage[]
  expectedCount: number
  error: Error | null
  onRetry: () => void
  onManage?: () => void
  back?: { label: string; onBack: () => void }
}) {
  const { close } = useModalController()

  return (
    <>
      {back ? (
        <button
          type="button"
          onClick={back.onBack}
          aria-label={back.label}
          title={back.label}
          className={cn(OVER_IMAGE, "left-3.5")}
        >
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
        </button>
      ) : null}
      <button
        type="button"
        onClick={close}
        // La vue a remplacé celle qui portait le focus : il reste dans la fenêtre.
        autoFocus
        aria-label={MODAL.button.close}
        className={cn(OVER_IMAGE, "right-3.5")}
      >
        <XIcon aria-hidden="true" className="size-4" />
      </button>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <DecoratorWorksHero
          profile={profile}
          cover={works ? (works[0]?.url ?? null) : undefined}
        />
        <div className="flex items-center justify-between gap-3 px-[18px] pt-[18px] pb-3 md:px-8 md:pt-[22px] md:pb-3.5">
          <h3 className="text-xs font-bold tracking-[0.16em] uppercase">
            {DECORATOR.works.title}
            <span className="ml-1.5 tracking-normal text-meta">
              {works ? works.length : expectedCount}
            </span>
          </h3>
          {/* Sans image, le bouton est dans l'état vide de la mosaïque. */}
          {onManage && works && works.length > 0 ? (
            <Button type="button" onClick={onManage}>
              <ImagePlusIcon aria-hidden="true" />
              {DECORATOR.works.manage.open}
            </Button>
          ) : null}
        </div>
        <DecoratorWorksMosaic
          works={works}
          expectedCount={expectedCount}
          error={error}
          onRetry={onRetry}
          onAdd={onManage}
        />
      </div>
    </>
  )
}
