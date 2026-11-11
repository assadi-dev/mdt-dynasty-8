"use client"

import { motion } from "motion/react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { cn } from "cn"

import { useHiddenOverHero } from "../../hooks/use-hidden-over-hero"
import { CATALOG_NAV_LINKS, isCatalogNavLinkActive } from "../../lib/nav-links"

const MotionLink = motion.create(Link)

// Les ressorts de l'`AnimatedSidebar` du back-office (`components/ui/animated-sidebar-utils/ease.ts`) : un déplacement
// de pastille vif qui se pose sans rebond, un retour d'appui court.
const SPRING_LAYOUT = {
  type: "spring",
  stiffness: 520,
  damping: 42,
  mass: 0.8,
} as const
const SPRING_PRESS = { type: "spring", stiffness: 700, damping: 35 } as const
const FADE = { duration: 0.15 } as const

// Les entrées ont la même largeur (`flex-1`) : une pastille de cette largeur — la barre moins ses deux `p-1.5`, en parts
// égales — se place sur l'entrée n par une translation de n × 100 % **de sa propre largeur**. Pas de mesure, pas de
// `layoutId` : le fondu enchaîné automatique des éléments partagés de Motion s'est figé à une opacité de ~0 quand un rendu
// l'interrompait (la navigation), et la pastille restait invisible.
const PILL_WIDTH = `calc((100% - 0.75rem) / ${CATALOG_NAV_LINKS.length})`
const slideTo = (index: number) => ({ x: `${index * 100}%` })
const PILL =
  "pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 rounded-full"

// Un clic ordinaire, celui qui change de page : ni Cmd / Ctrl / Maj / Alt (nouvel onglet, nouvelle fenêtre), ni un autre
// bouton que le principal.
const isPlainClick = (event: React.MouseEvent) =>
  event.button === 0 &&
  !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)

// La barre du bas du catalogue public, **sous `lg` seulement** : la pilule flottante de la maquette mobile (`Tab Bar`
// du BO, `HEsTY` : 62 px de haut, rayon plein, fond `surface-1` à 85 % flouté, liseré `cream/12`, une marge de 16 px sur
// les côtés et de 12 px en bas), reprise sur le thème lux. Trois entrées de `CATALOG_NAV_LINKS` — Accueil, Biens,
// Décorateurs — : une icône de 21 px sur un libellé de 10 px, la page courante dans une pastille or (`gold/14`, icône or,
// libellé `gold-soft` en 600), comme le lien actif de la navbar. C'est elle qui porte les liens tant que la navbar du haut
// ne les a pas (`GlassNavbar` les affiche dès `lg`).
//
// **Les pastilles suivent l'utilisateur** (Motion, les ressorts de la sidebar du BO) :
//  - la pastille or **glisse** d'une entrée à l'autre. Elle part **au clic**, sans attendre la nouvelle page (`pending`,
//    remis à zéro dès que l'URL change : `aria-current`, lui, ne suit que l'URL) ;
//  - une pastille crème discrète **suit le pointeur** (la souris, jamais le toucher : il n'y survole rien) et le focus
//    clavier, d'une entrée à l'autre ; elle apparaît à l'endroit survolé et ne glisse que d'une entrée à l'autre ;
//  - l'entrée **s'enfonce** sous le doigt (`whileTap`).
// `MotionConfig reducedMotion="user"` (`components/providers.tsx`) coupe les déplacements et l'échelle pour qui a réduit
// les animations : les pastilles changent alors de place d'un coup.
//
// Montée par `app/(public)/(catalog)/layout.tsx`, donc sur `/`, `/properties`, la fiche d'un bien et `/decorators`, jamais
// sur `/connexion` ni dans le back-office. `z-40` : sous la navbar et sous les fenêtres et listes déroulantes (`z-50`), qui
// passent devant. Le conteneur laisse passer les clics autour de la pilule (`pointer-events-none`).
//
// **Sur le hero de l'accueil, elle est masquée** (descendue hors de l'écran, en fondu) jusqu'à 100 px de défilement
// (`useHiddenOverHero`) ; masquée, elle est `inert` : ni clic ni focus clavier sur ce qu'on ne voit pas.
export function CatalogTabBar() {
  const pathname = usePathname()
  const hidden = useHiddenOverHero()
  // L'entrée sous le pointeur ou le focus : `index` reste à la dernière entrée touchée quand `active` retombe, pour que la
  // pastille s'efface là où elle était ; `jump` : elle vient d'apparaître, elle se pose sans glisser depuis l'ancienne place.
  const [hover, setHover] = useState({ index: 0, active: false, jump: true })
  // L'entrée choisie au clic et la page d'où l'on est parti : elle ne vaut que tant que l'URL n'a pas changé.
  const [pending, setPending] = useState<{ href: string; from: string } | null>(
    null
  )
  if (pending && pending.from !== pathname) setPending(null)

  const current = CATALOG_NAV_LINKS.find((link) =>
    isCatalogNavLinkActive(link.href, pathname)
  )
  const lit = pending?.from === pathname ? pending.href : current?.href
  const litIndex = CATALOG_NAV_LINKS.findIndex((link) => link.href === lit)
  const hoverVisible = hover.active && hover.index !== litIndex

  const point = (index: number) =>
    setHover((previous) => ({ index, active: true, jump: !previous.active }))
  const release = () => setHover((previous) => ({ ...previous, active: false }))

  return (
    <div
      inert={hidden}
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none lg:hidden",
        hidden && "translate-y-full opacity-0"
      )}
    >
      <nav
        aria-label="Navigation mobile"
        onPointerLeave={release}
        className="pointer-events-auto relative flex h-15.5 items-center rounded-full border border-lux-cream/12 bg-lux-surface-1/85 p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.5)] backdrop-blur-lux-lg"
      >
        <motion.span
          aria-hidden
          data-pill="hover"
          data-index={hover.index}
          data-visible={hoverVisible}
          initial={false}
          animate={{ ...slideTo(hover.index), opacity: hoverVisible ? 1 : 0 }}
          transition={{
            x: hover.jump ? { duration: 0 } : SPRING_LAYOUT,
            opacity: FADE,
          }}
          style={{ width: PILL_WIDTH }}
          className={cn(PILL, "bg-lux-cream/8")}
        />
        <motion.span
          aria-hidden
          data-pill="lit"
          data-index={litIndex}
          initial={false}
          animate={{
            ...slideTo(Math.max(litIndex, 0)),
            opacity: litIndex < 0 ? 0 : 1,
          }}
          transition={{ x: SPRING_LAYOUT, opacity: FADE }}
          style={{ width: PILL_WIDTH }}
          className={cn(PILL, "bg-lux-gold/14")}
        />
        {CATALOG_NAV_LINKS.map(({ label, href, icon: Icon }, index) => {
          const isLit = href === lit
          return (
            <MotionLink
              key={label}
              href={href}
              aria-current={href === current?.href ? "page" : undefined}
              data-lit={isLit ? "" : undefined}
              whileTap={{ scale: 0.92 }}
              transition={SPRING_PRESS}
              onClick={(event) => {
                if (isPlainClick(event)) setPending({ href, from: pathname })
              }}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") point(index)
              }}
              onFocus={() => point(index)}
              onBlur={release}
              className={cn(
                "relative flex h-full flex-1 flex-col items-center justify-center gap-0.75 rounded-full font-lux-body text-[10px] text-lux-muted transition-colors focus-visible:shadow-lux-focus focus-visible:outline-none",
                isLit
                  ? "font-semibold text-lux-gold-soft"
                  : "font-medium hover:text-lux-cream"
              )}
            >
              <Icon
                aria-hidden
                className={cn("size-5.25", isLit && "text-lux-gold")}
              />
              {label}
            </MotionLink>
          )
        })}
      </nav>
    </div>
  )
}
