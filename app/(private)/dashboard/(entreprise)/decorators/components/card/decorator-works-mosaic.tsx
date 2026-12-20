"use client"

import "react-photo-view/dist/react-photo-view.css"

import { ImagePlusIcon, ImagesIcon } from "lucide-react"
import { motion } from "motion/react"
import dynamic from "next/dynamic"
import { useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { DECORATOR } from "@/constants/decorator"
import { NotFound } from "@/core/http/http-errors"
import type { DecoratorWork } from "@/features/decorators/dto/schema"
import { useViewerOverModal } from "@/hooks/use-viewer-over-modal"
import { EASE_OUT } from "@/lib/animation"

// La visionneuse plein écran (image entière, précédente / suivante, zoom), chargée à la première ouverture.
const PhotoSlider = dynamic(
  () => import("react-photo-view").then((module) => module.PhotoSlider),
  { ssr: false }
)

// Des hauteurs variées, répétées : la mosaïque ne dépend pas des proportions des images, rien ne saute au
// chargement.
const RATIOS = ["4/5", "1/1", "3/4", "4/3", "3/4", "4/5", "4/3", "1/1"]
const ratioAt = (index: number) => RATIOS[index % RATIOS.length]

// 4 colonnes dès `md`, 3 à partir de 480 px, 2 en dessous.
const MOSAIC =
  "columns-2 gap-2 px-[18px] pb-[22px] min-[480px]:columns-3 md:columns-4 md:gap-2.5 md:px-8 md:pb-[30px]"
const ITEM = "mb-2 break-inside-avoid md:mb-2.5"

// Le décalage d'entrée d'une image, borné : la 30ᵉ n'attend pas une seconde et demie.
const entranceDelay = (index: number) => Math.min(index, 11) * 0.04

// Les images d'un décorateur en mosaïque, avec ses états (chargement, erreur, aucune image). Un clic ouvre
// l'image entière.
export function DecoratorWorksMosaic({
  works,
  expectedCount,
  error,
  onRetry,
  onAdd,
}: {
  // `undefined` tant que la lecture n'a pas répondu.
  works?: DecoratorWork[]
  // Le nombre connu de la liste : autant de cases grises pendant le chargement.
  expectedCount: number
  error: Error | null
  onRetry: () => void
  // Ouvre « Gérer les images » ; absent sans le droit d'en ajouter.
  onAdd?: () => void
}) {
  const [index, setIndex] = useState(0)
  const [isOpen, setIsOpen] = useState(false)
  const [hasOpened, setHasOpened] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  useViewerOverModal(isOpen, () => setIsOpen(false))

  if (!works) {
    if (error) {
      return (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 px-6 pt-4 pb-10 text-center"
        >
          <p className="text-sm text-fg-2">
            {error instanceof NotFound
              ? DECORATOR.detail.notFound
              : DECORATOR.works.error}
          </p>
          {error instanceof NotFound ? null : (
            <Button type="button" variant="outline" onClick={onRetry}>
              {DECORATOR.works.retry}
            </Button>
          )}
        </div>
      )
    }
    return (
      <ul role="status" aria-label={DECORATOR.works.loading} className={MOSAIC}>
        {Array.from({ length: Math.min(expectedCount || 4, 8) }, (_, item) => (
          <li key={item} className={ITEM}>
            <Skeleton
              className="w-full rounded-[10px] bg-foreground/10"
              style={{ aspectRatio: ratioAt(item) }}
            />
          </li>
        ))}
      </ul>
    )
  }

  if (works.length === 0) {
    return (
      <div className="mx-[18px] mb-[22px] flex flex-1 flex-col items-center justify-center gap-3 rounded-[14px] border border-dashed border-border px-6 py-10 text-center md:mx-8 md:mb-[30px]">
        <ImagesIcon aria-hidden="true" className="size-8 text-gold" />
        <p className="text-[15px] font-semibold text-foreground">
          {DECORATOR.works.empty.title}
        </p>
        <p className="text-[13px] text-meta">
          {onAdd
            ? DECORATOR.works.addFirst.description
            : DECORATOR.works.empty.description}
        </p>
        {onAdd ? (
          <Button type="button" onClick={onAdd}>
            <ImagePlusIcon aria-hidden="true" />
            {DECORATOR.works.addFirst.button}
          </Button>
        ) : null}
      </div>
    )
  }

  return (
    <>
      <ul className={MOSAIC}>
        {works.map((work, position) => (
          <motion.li
            key={work.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.35,
              ease: EASE_OUT,
              delay: entranceDelay(position),
            }}
            className={ITEM}
          >
            <button
              type="button"
              aria-label={DECORATOR.works.tile(position + 1, works.length)}
              onClick={(event) => {
                trigger.current = event.currentTarget
                setIndex(position)
                setHasOpened(true)
                setIsOpen(true)
              }}
              style={{ aspectRatio: ratioAt(position) }}
              className="group relative block w-full cursor-zoom-in overflow-hidden rounded-[10px] bg-secondary outline-none focus-visible:shadow-lux-focus"
            >
              {/* Image servie par `/api/v1/media` (session) : `next/image` n'a rien à optimiser ici. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={work.url}
                alt=""
                loading="lazy"
                draggable={false}
                className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
              <span
                aria-hidden="true"
                className="dark absolute inset-0 bg-linear-to-t from-background/55 to-transparent to-45% opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
              />
            </button>
          </motion.li>
        ))}
      </ul>

      {hasOpened ? (
        <PhotoSlider
          images={works.map((work) => ({ key: work.id, src: work.url }))}
          visible={isOpen}
          onClose={() => setIsOpen(false)}
          index={index}
          onIndexChange={setIndex}
          afterClose={() => trigger.current?.focus()}
        />
      ) : null}
    </>
  )
}
