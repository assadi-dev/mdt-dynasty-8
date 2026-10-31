"use client"

import { useState } from "react"

import { PROPERTY_FALLBACK_IMAGE } from "@/constants/property"
import { cn } from "@/lib/utils"

// La vignette de couverture d'un bien (maquette `ohrcM`) : 60 × 42, rayon 8, contour `lux-cream/12`,
// atténuée à 45 % quand le bien est hors ligne. La photo est décorative (le nom du bien est à côté) : `alt`
// vide. C'est l'adresse d'une route de l'app (`/api/v1/media?key=`) : `next/image` n'a rien à optimiser ici.
//
// Sans photo, ou si la photo ne se charge pas (session expirée, fichier retiré), l'image de secours
// prend sa place (`PROPERTY_FALLBACK_IMAGE`). On retient l'adresse qui a échoué, pas un simple « échec » : une
// nouvelle adresse (la liste s'est rechargée) est de nouveau essayée.
export function PropertyCover({
  url,
  offline = false,
  className,
}: {
  url: string | null | undefined
  offline?: boolean
  className?: string
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const src = url && url !== failedUrl ? url : PROPERTY_FALLBACK_IMAGE

  return (
    <span
      className={cn(
        "block h-[42px] w-[60px] shrink-0 overflow-hidden rounded-lg border border-lux-cream/12 bg-lux-surface-3",
        offline && "opacity-45",
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        loading="lazy"
        onError={() => {
          // Le secours ne se rejoue pas : s'il manque lui aussi, le cadre reste vide.
          if (src !== PROPERTY_FALLBACK_IMAGE) setFailedUrl(src)
        }}
        className="size-full object-cover"
      />
    </span>
  )
}
