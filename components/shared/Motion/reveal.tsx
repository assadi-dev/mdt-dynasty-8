"use client"

import { motion, type Variants } from "motion/react"
import { useMemo } from "react"

import { EASE_OUT } from "@/lib/animation"

// Apparition en cascade : un `Reveal` entre (fondu + glissement), puis les `RevealItem` qu'il
// contient le suivent l'un après l'autre. Les étiquettes `hidden` / `show` se transmettent à
// travers les éléments intermédiaires (div, section, composant serveur…) : seuls les
// éléments animés doivent être des `Reveal` / `RevealItem`.
//
//   <Reveal>                         ← se déclenche tout seul au montage
//     <RevealItem>…</RevealItem>     ← entre après lui, puis chacun à son tour
//     <RevealItem as="section">…</RevealItem>
//   </Reveal>
//
// Un `RevealItem` hors de tout `Reveal` s'affiche tel quel (rien n'est masqué). Sous
// `prefers-reduced-motion`, `MotionConfig` (cf. `Providers`) retire le glissement et
// l'échelle : il reste le fondu.

const DURATION = 0.5
// Un parent attend ce délai avant de lancer ses enfants : lui d'abord, eux ensuite.
const CHILDREN_DELAY = 0.12
const DEFAULT_STAGGER = 0.07
const DEFAULT_OFFSET = 14

type Origin = {
  x?: number
  y?: number
  // Départ à cette échelle (ex. 0.6) : un médaillon qui « apparaît ».
  scale?: number
}

type Tag = "div" | "section" | "span" | "fieldset" | "header"

const TAGS = {
  div: motion.div,
  section: motion.section,
  span: motion.span,
  fieldset: motion.fieldset,
  header: motion.header,
} satisfies Record<Tag, unknown>

function variantsFactory({
  from,
  delay,
  stagger,
  bare = false,
  inheritDelay = false,
}: {
  from: Origin
  delay: number
  stagger: number
  bare?: boolean
  // Ne pas écrire `delay` dans la transition : Motion fusionne `{ delay: <celui du parent>, ...transition }`,
  // un `delay: 0` écrit ici écraserait donc le `delayChildren` / `staggerChildren` du parent.
  inheritDelay?: boolean
}): Variants {
  // Racine « nue » : elle ne bouge pas elle-même, elle ne fait que lancer ses enfants.
  if (bare) {
    return {
      hidden: {},
      show: {
        transition: {
          delayChildren: delay + CHILDREN_DELAY,
          staggerChildren: stagger,
        },
      },
    }
  }
  return {
    hidden: {
      opacity: 0,
      x: from.x ?? 0,
      y: from.y ?? 0,
      scale: from.scale ?? 1,
    },
    show: {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      transition: {
        duration: DURATION,
        ease: EASE_OUT,
        ...(inheritDelay ? {} : { delay }),
        delayChildren: delay + CHILDREN_DELAY,
        staggerChildren: stagger,
      },
    },
  }
}

type RevealBaseProps = {
  as?: Tag
  className?: string
  // Nom accessible d'une `section`.
  "aria-label"?: string
  // Point de départ : par défaut, 14 px plus bas.
  from?: Origin
  // Attente avant l'apparition (secondes), pour décaler deux colonnes l'une de l'autre.
  delay?: number
  // Écart entre deux enfants (secondes).
  stagger?: number
  children?: React.ReactNode
}

// Racine d'une cascade : se joue au montage, et se rejoue quand `show` repasse à vrai (un
// panneau d'onglet qu'on rouvre). `show={false}` le replie sans le démonter.
export function Reveal({
  as = "div",
  className,
  "aria-label": ariaLabel,
  from = { y: DEFAULT_OFFSET },
  delay = 0,
  stagger = DEFAULT_STAGGER,
  show = true,
  bare = false,
  children,
}: RevealBaseProps & {
  show?: boolean
  // La racine reste immobile et opaque : seuls ses `RevealItem` apparaissent. Pour un
  // panneau dont le contenu entre déjà carte par carte.
  bare?: boolean
}) {
  const Component = TAGS[as] as typeof motion.div
  const { x, y, scale } = from
  const variants = useMemo(
    () => variantsFactory({ from: { x, y, scale }, delay, stagger, bare }),
    [x, y, scale, delay, stagger, bare]
  )

  return (
    <Component
      className={className}
      aria-label={ariaLabel}
      variants={variants}
      initial="hidden"
      animate={show ? "show" : "hidden"}
    >
      {children}
    </Component>
  )
}

// Élément d'une cascade : reprend l'état de son `Reveal` ancêtre. Peut contenir d'autres
// `RevealItem`, qui le suivent à leur tour.
//
// `staggered` : l'élément attend vraiment son tour (`delayChildren` + rang × `stagger` du parent).
// Sans lui, sa transition porte `delay: 0`, qui écrase le délai du parent : tous les éléments
// d'un même `Reveal` entrent en même temps. C'est le comportement actuel des pages qui ne le
// passent pas ; le changer pour toutes changerait leur rythme, à décider page par page.
export function RevealItem({
  as = "div",
  className,
  "aria-label": ariaLabel,
  from = { y: DEFAULT_OFFSET },
  stagger = DEFAULT_STAGGER,
  staggered = false,
  children,
}: Omit<RevealBaseProps, "delay"> & { staggered?: boolean }) {
  const Component = TAGS[as] as typeof motion.div
  const { x, y, scale } = from
  const variants = useMemo(
    () =>
      variantsFactory({
        from: { x, y, scale },
        delay: 0,
        stagger,
        inheritDelay: staggered,
      }),
    [x, y, scale, stagger, staggered]
  )

  return (
    <Component className={className} aria-label={ariaLabel} variants={variants}>
      {children}
    </Component>
  )
}
