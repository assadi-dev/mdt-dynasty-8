"use client"

import { cn } from "cn"
import Image from "next/image"
import { useState } from "react"

import { PROPERTY_FALLBACK_IMAGE } from "@/constants/property"
import { MEDIA_URL } from "@/lib/media-url"

type PropertyPhotoProps = {
  // L'adresse de la couverture, `null` sans photo.
  src: string | null | undefined
  sizes: string
  priority?: boolean
  className?: string
}

// La photo d'un bien qui remplit son cadre (le parent est `relative` et fixe la taille) : décorative, le nom du
// bien est à côté (`alt` vide). Sans photo, ou si elle ne se charge pas (fichier retiré, bien repassé hors ligne),
// l'image de secours prend sa place. On retient l'adresse qui a échoué, pas un simple « échec » : une nouvelle
// adresse est de nouveau essayée.
//
// Une photo de bien est servie par une route de l'app (`/api/v1/media?key=`) : `next/image` n'a rien à optimiser
// et refuse de toute façon une adresse locale à paramètre sans `images.localPatterns`. Elle passe donc brute.
export function PropertyPhoto({
  src,
  sizes,
  priority = false,
  className,
}: PropertyPhotoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const shown = src && src !== failedSrc ? src : PROPERTY_FALLBACK_IMAGE

  return (
    <Image
      src={shown}
      alt=""
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={shown.startsWith(MEDIA_URL)}
      onError={() => {
        // Le secours ne se rejoue pas : s'il manque lui aussi, le cadre reste vide.
        if (shown !== PROPERTY_FALLBACK_IMAGE) setFailedSrc(shown)
      }}
      className={cn("object-cover", className)}
    />
  )
}
