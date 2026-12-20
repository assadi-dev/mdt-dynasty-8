"use client"

import { cn } from "cn"
import { AwardIcon, ClockIcon, type LucideIcon } from "lucide-react"
import { useState } from "react"

import { DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { DECORATOR } from "@/constants/decorator"
import type { Decorator } from "@/features/decorators/dto/schema"
import { toFullName, toInitials } from "@/lib/full-name"

import { useDominantColor } from "../../hooks/use-dominant-color"

function Chip({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <li className="inline-flex h-7 items-center gap-1.5 rounded-full border border-border bg-card/55 px-[11px] text-[11.5px] font-semibold backdrop-blur-sm">
      <Icon aria-hidden="true" className="size-[13px] text-gold" />
      {label}
    </li>
  )
}

// Le haut de la fiche, comme une affiche de film : la première réalisation en fond, fondue dans la carte, puis la
// photo du décorateur, son nom, son type de décoration, son expérience et son temps de création. Sans réalisation,
// le haut prend la couleur dominante de sa photo. Le titre et la description de la fenêtre sont ici.
export function DecoratorWorksHero({
  decorator,
  cover,
}: {
  decorator: Decorator
  // L'adresse de la première réalisation ; `null` : il n'en a pas ; `undefined` : pas encore lue.
  cover: string | null | undefined
}) {
  const name = toFullName(decorator)
  const [failedPhoto, setFailedPhoto] = useState(false)
  const photoUrl = failedPhoto ? null : decorator.photoUrl
  // Lue seulement sans réalisation (`cover === null`, pas pendant la lecture).
  const color = useDominantColor(cover === null ? photoUrl : null)

  return (
    <header className="relative isolate flex min-h-[340px] items-end px-[18px] pt-[22px] pb-1 max-[480px]:min-h-[390px] md:min-h-[370px] md:px-8 md:pt-7 md:pb-1.5">
      <div
        aria-hidden="true"
        data-slot="works-backdrop"
        className="absolute inset-0 -z-10"
      >
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover}
            alt=""
            draggable={false}
            className="size-full object-cover"
          />
        ) : null}
        {color ? (
          // Une donnée lue sur la photo, pas une couleur du thème : le voile la fond dans la carte.
          <span
            data-slot="works-color"
            className="absolute inset-0 animate-in duration-500 fade-in"
            style={{ backgroundColor: color }}
          />
        ) : null}
        {/* Le voile de côté protège le texte d'une image ; sur un aplat, il ne ferait que le délaver. */}
        <span
          className={cn(
            "absolute inset-0 bg-scrim-poster dark:[--veil-mid-at:30%] dark:[--veil-mid:88%] dark:[--veil-top-at:68%]",
            cover === null && "[--veil-side:0%]"
          )}
        />
      </div>

      <div className="flex w-full min-w-0 items-end gap-4 max-[480px]:flex-col max-[480px]:items-start max-[480px]:gap-3 md:gap-6">
        <div className="grid aspect-3/4 w-28 shrink-0 place-items-center overflow-hidden rounded-xl border border-foreground/20 bg-background font-lux text-[44px] font-semibold text-gold shadow-2xl max-[480px]:w-24 md:w-[156px]">
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoUrl}
              alt={DECORATOR.works.photoAlt(name)}
              draggable={false}
              onError={() => setFailedPhoto(true)}
              className="size-full object-cover object-[center_20%]"
            />
          ) : (
            <span aria-hidden="true">{toInitials(decorator)}</span>
          )}
        </div>

        <div className="min-w-0 pb-1.5">
          <p className="text-[11px] font-bold tracking-[0.18em] text-gold uppercase">
            {DECORATOR.works.eyebrow}
          </p>
          <DialogTitle className="mt-1.5 font-lux text-[34px] leading-[1.02] font-bold text-balance max-[480px]:text-[32px] md:text-[46px]">
            {name}
          </DialogTitle>
          <DialogDescription
            className={cn(
              "mt-2 line-clamp-3 max-w-[58ch] font-lux text-base leading-[1.35] font-medium text-fg-2 italic md:text-[19px]",
              // La fenêtre garde une description pour les lecteurs d'écran.
              !decorator.decorationType && "sr-only"
            )}
          >
            {decorator.decorationType || DECORATOR.works.eyebrow}
          </DialogDescription>
          {decorator.experience || decorator.averageCreationTime ? (
            <ul className="mt-2.5 flex flex-wrap gap-2 md:mt-3.5">
              {decorator.experience ? (
                <Chip icon={AwardIcon} label={decorator.experience} />
              ) : null}
              {decorator.averageCreationTime ? (
                <Chip icon={ClockIcon} label={decorator.averageCreationTime} />
              ) : null}
            </ul>
          ) : null}
        </div>
      </div>
    </header>
  )
}
