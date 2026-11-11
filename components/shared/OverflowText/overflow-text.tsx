"use client"

import { cn } from "cn"
import { useEffect, useRef, useState, type CSSProperties } from "react"

import styles from "./overflow-text.module.css"

// Vitesse de lecture du défilement, en px par seconde : assez lente pour lire le titre en le voyant passer.
const SPEED = 36
// La part d'un cycle que prend une course (aller ou retour), cf. `@keyframes slide` : le reste est la pause.
const TRAVEL_SHARE = 0.35
// Un cycle ne dure jamais moins de 4 s, même pour quelques pixels de course : une pause trop courte ne se lit pas.
const MIN_DURATION = 4
// En dessous de 1 px de débordement (arrondis de la mise en page), le texte tient : rien ne bouge.
const OVERFLOW_TOLERANCE = 1

// Un texte sur une seule ligne qui, s'il est trop long pour sa place, **défile de gauche à droite** au lieu d'être coupé
// net. Il remplace `truncate` : au repos il est tronqué avec « … » exactement comme avant ; seul un texte qui déborde est
// animé, jamais un texte qui tient.
//
// **Quand il bouge** (le CSS décide, `overflow-text.module.css`) : sur un écran tactile, en boucle tant qu'il est à l'écran
// (aucun survol possible) ; avec une souris, au survol ou au focus clavier de l'ancêtre marqué `data-overflow-scope`
// (une carte), ou du texte lui-même s'il n'y en a pas. Sous `prefers-reduced-motion`, il ne bouge jamais : le « … » reste.
// Mouvement : `transform` seul, en CSS ; le composant mesure le débordement et pose la course et la durée en variables.
//
// Le texte entier reste dans le DOM (lecteurs d'écran, sélection) : seul l'affichage change. Il se pose dans l'élément
// qui porte le sens (un `h3`, un lien) et prend la largeur de sa place : ce parent doit pouvoir rétrécir (`min-w-0` dans
// une ligne flex). `children` est du texte, pas du JSX : c'est lui qui est mesuré.
export function OverflowText({
  children,
  className,
}: {
  children: string
  className?: string
}) {
  const viewportRef = useRef<HTMLSpanElement>(null)
  const textRef = useRef<HTMLSpanElement>(null)
  // La course à parcourir pour révéler la fin du texte, en px ; 0 : il tient (ou pas encore mesuré, côté serveur).
  const [distance, setDistance] = useState(0)
  const [visible, setVisible] = useState(false)

  // La mesure : au repos comme en mouvement, `scrollWidth` du texte est sa largeur entière. Elle se refait quand la place
  // change (écran, grille) et quand les polices sont chargées (la largeur d'un titre change avec elles).
  useEffect(() => {
    const viewport = viewportRef.current
    const text = textRef.current
    if (!viewport || !text) return

    const measure = () => {
      const overflow = text.scrollWidth - viewport.clientWidth
      setDistance(overflow > OVERFLOW_TOLERANCE ? Math.ceil(overflow) : 0)
    }
    measure()

    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(measure)
    resizeObserver?.observe(viewport)
    const fonts = typeof document === "undefined" ? undefined : document.fonts
    void fonts?.ready.then(measure)
    fonts?.addEventListener("loadingdone", measure)

    return () => {
      resizeObserver?.disconnect()
      fonts?.removeEventListener("loadingdone", measure)
    }
  }, [children])

  // Le défilement tactile ne tourne que pour un texte à l'écran. L'observateur n'existe que pour un texte qui déborde :
  // une page de dizaines de titres n'en crée que pour ceux qui bougent.
  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport || distance === 0) return
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting)
    )
    observer.observe(viewport)
    return () => {
      observer.disconnect()
      setVisible(false)
    }
  }, [distance])

  const duration =
    Math.round(Math.max(MIN_DURATION, distance / SPEED / TRAVEL_SHARE) * 10) /
    10

  return (
    <span
      ref={viewportRef}
      data-overflowing={distance > 0 ? "" : undefined}
      data-visible={visible ? "" : undefined}
      style={
        distance > 0
          ? ({
              "--overflow-distance": `${distance}px`,
              "--overflow-duration": `${duration}s`,
            } as CSSProperties)
          : undefined
      }
      className={cn(styles.viewport, className)}
    >
      <span ref={textRef} className={styles.text}>
        {children}
      </span>
    </span>
  )
}
