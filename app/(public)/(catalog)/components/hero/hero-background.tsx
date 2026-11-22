"use client"

import { getImageProps } from "next/image"

import { useMediaQuery } from "@/hooks/use-media-query"

const HERO_VIDEO = "/videos/hero.mp4"
const HERO_POSTER = "/images/hero-poster.jpg"

// Sous `md`, aucune image ni vidéo : le fond sombre et ses voiles seuls. En mouvement réduit sur grand écran, l'image
// seule ; la vidéo n'est alors pas téléchargée.
const SHOWS_IMAGE = "(min-width: 48rem)"
const PLAYS_VIDEO = `${SHOWS_IMAGE} and (prefers-reduced-motion: no-preference)`

// Une image transparente d'un pixel : la balise `img` d'un `picture` en exige une, que le téléphone affiche à la place du
// visuel (il ne télécharge alors rien du poster).
const BLANK_IMAGE =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"

// Fond du hero et ses voiles (frame `AzNTe`). La première et la dernière image de la vidéo sont
// l'image de secours : la boucle ne saute pas, et l'arrivée de la vidéo non plus.
//
// **Pas d'image sur mobile** : le poster est servi par un `picture` dont la seule source n'existe qu'à partir de `md`
// (`getImageProps`, la direction artistique de Next : le poster reste optimisé et préchargé en priorité sur grand écran).
// Sous `md`, le navigateur ne choisit aucune source, n'affiche que l'image transparente et ne télécharge pas le poster ;
// le fond `lux-ink` du conteneur, assombri par les voiles, fait le décor.
// `sizes` suit `object-cover` : en portrait, c'est la hauteur (ratio 1,84) qui fixe la largeur affichée.
export function HeroBackground() {
  const playsVideo = useMediaQuery(PLAYS_VIDEO)
  const {
    props: { srcSet, sizes },
  } = getImageProps({
    src: HERO_POSTER,
    alt: "",
    fill: true,
    priority: true,
    sizes: "max(100vw, 184vh)",
  })

  return (
    <div aria-hidden className="absolute inset-0 bg-background">
      <picture>
        <source media={SHOWS_IMAGE} srcSet={srcSet} sizes={sizes} />
        <img
          src={BLANK_IMAGE}
          alt=""
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 size-full object-cover"
        />
      </picture>
      {playsVideo && (
        <video
          className="absolute inset-0 size-full object-cover"
          src={HERO_VIDEO}
          poster={HERO_POSTER}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
        />
      )}
      <div className="absolute inset-0 bg-background/50" />
      <div className="absolute inset-0 bg-scrim-hero-vignette" />
      <div className="absolute inset-0 bg-scrim-hero-bottom" />
    </div>
  )
}
