"use client"

import { cn } from "cn"
import Image from "next/image"
import { useState } from "react"

import { PROPERTY_FALLBACK_IMAGE } from "@/constants/property"
import { MEDIA_URL } from "@/lib/media-url"

import type { PhotoLoading } from "../lib/photo-loading"

type PropertyPhotoProps = PhotoLoading & {
  // L'adresse de la couverture, `null` sans photo.
  src: string | null | undefined
  // Vide quand le nom est écrit à côté (la photo est alors décorative) ; à donner quand la photo est le contenu.
  alt?: string
  sizes: string
  priority?: boolean
  // L'image qui remplace une photo absente ou qui ne charge pas : celle d'un bien par défaut ; `null` pour n'en mettre
  // aucune (le portrait d'un décorateur : ce sont ses initiales, posées derrière la photo, qui restent visibles).
  fallback?: string | null
  className?: string
}

// La photo d'un bien qui remplit son cadre (le parent est `relative` et fixe la taille) : décorative par défaut, le nom
// du bien est à côté (`alt` vide). Sans photo, ou si elle ne se charge pas (fichier retiré, bien repassé hors ligne),
// l'image de secours (`fallback`) prend sa place. Sert aussi au portrait d'un décorateur, avec `fallback={null}`.
// On retient l'adresse qui a échoué, pas un simple « échec » : une nouvelle adresse est de nouveau essayée.
//
// Une photo de bien est servie par une route de l'app (`/api/v1/media?key=`) : `next/image` n'a rien à optimiser
// et refuse de toute façon une adresse locale à paramètre sans `images.localPatterns`. Elle passe donc brute.
export function PropertyPhoto({
  src,
  alt = "",
  sizes,
  priority = false,
  loading,
  fetchPriority,
  fallback = PROPERTY_FALLBACK_IMAGE,
  className,
}: PropertyPhotoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const shown = src && src !== failedSrc ? src : fallback
  // Ni photo ni image de secours : rien n'est dessiné, ce qui est derrière le cadre reste visible.
  if (!shown) return null

  return (
    <Image
      src={shown}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      loading={loading}
      fetchPriority={fetchPriority}
      unoptimized={shown.startsWith(MEDIA_URL)}
      onError={() => {
        // Le secours ne se rejoue pas : s'il manque lui aussi, le cadre reste vide.
        if (shown !== fallback) setFailedSrc(shown)
      }}
      className={cn("object-cover", className)}
    />
  )
}
