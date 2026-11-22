"use client"

import { AwardIcon, CalendarIcon, CameraIcon, XIcon } from "lucide-react"
import { useState } from "react"

import { DECORATOR } from "@/constants/decorator"
import type { Decorator } from "@/features/decorators/dto/schema"
import { toFullName, toInitials } from "@/lib/full-name"

import { formatDecoratorDate } from "../../services/decorators.utils"

const CHIP =
  "inline-flex max-w-full items-center gap-[5px] rounded-full border border-foreground/20 bg-background/65 px-[9px] py-[3px] text-[11px] leading-none font-semibold text-foreground"

// La croix du panneau : aussi dans ses états de chargement et d'erreur.
export function DecoratorDetailClose({ onClose }: { onClose: () => void }) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label={DECORATOR.detail.close}
      className="grid size-[30px] cursor-pointer place-items-center rounded-full bg-background/65 text-foreground outline-none hover:bg-background/85 focus-visible:shadow-lux-focus"
    >
      <XIcon aria-hidden="true" className="size-3.5" />
    </button>
  )
}

// Le portrait : la photo du décorateur, recadrée pour remplir la zone ; sans photo, ou si elle ne se charge
// pas, les initiales en tiennent lieu. Le dégradé foncit vers le bas pour que le nom et les pastilles
// (expérience, date d'ajout) restent lisibles.
export function DecoratorDetailHeader({
  decorator,
  onClose,
  onChangePhoto,
}: {
  decorator: Decorator
  onClose: () => void
  // « Changer la photo » (`decorator:update-photo`) : la pastille n'existe qu'avec cette action.
  onChangePhoto?: () => void
}) {
  const [failedUrl, setFailedUrl] = useState<string>()
  const photoUrl =
    decorator.photoUrl && decorator.photoUrl !== failedUrl
      ? decorator.photoUrl
      : null

  return (
    <header className="dark relative flex h-60 flex-col justify-between overflow-hidden bg-primary/12">
      {photoUrl ? (
        // Image servie par `/api/v1/media` : `next/image` n'a rien à optimiser ici.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={photoUrl}
          src={photoUrl}
          alt=""
          draggable={false}
          onError={() => setFailedUrl(photoUrl)}
          className="absolute inset-0 size-full object-cover object-[center_22%]"
        />
      ) : (
        <span
          aria-hidden="true"
          className="absolute inset-0 grid place-items-center pb-12 text-[96px] font-bold text-gold/30"
        >
          {toInitials(decorator)}
        </span>
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-b from-background/20 via-transparent via-30% to-card/95"
      />
      <div className="relative flex items-start justify-between p-3">
        {onChangePhoto ? (
          <button
            type="button"
            onClick={onChangePhoto}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-foreground/20 bg-background/65 px-2.5 py-1.5 text-[11.5px] leading-none font-semibold text-foreground backdrop-blur-lux-sm outline-none hover:bg-background/85 focus-visible:shadow-lux-focus"
          >
            <CameraIcon aria-hidden="true" className="size-3.5" />
            {DECORATOR.detail.changePhoto}
          </button>
        ) : (
          <span />
        )}
        <DecoratorDetailClose onClose={onClose} />
      </div>
      <div className="relative flex flex-col gap-1.5 px-[18px] pb-3.5">
        <h2 className="truncate text-[19px] font-bold text-foreground">
          {toFullName(decorator)}
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {decorator.experience ? (
            <span className={CHIP}>
              <AwardIcon
                aria-hidden="true"
                className="size-[11px] shrink-0 text-gold"
              />
              <span className="truncate">{decorator.experience}</span>
            </span>
          ) : null}
          <span className={CHIP}>
            <CalendarIcon
              aria-hidden="true"
              className="size-[11px] shrink-0 text-gold"
            />
            {DECORATOR.detail.since} {formatDecoratorDate(decorator.createdAt)}
          </span>
        </div>
      </div>
    </header>
  )
}
