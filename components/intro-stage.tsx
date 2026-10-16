"use client"

import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { useRef } from "react"

import { cn } from "@/lib/utils"

import { INTRO_CARD_AT, INTRO_CARD_DURATION } from "../services/animation"

gsap.registerPlugin(useGSAP)

// Scène de la page : GSAP orchestre l'entrée des éléments marqués `data-intro`
// (logo, panneau, note) puis lance les boucles d'ambiance (halo, lueur).
// Ces éléments sont rendus à `opacity-0` côté serveur pour éviter un flash avant
// l'hydratation ; sous `prefers-reduced-motion`, ils sont affichés tels quels, sans boucle.
export function IntroStage({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  const scope = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia(scope.current ?? undefined)

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap
          .timeline({ defaults: { ease: "expo.out" } })
          .to(
            "[data-glow]",
            { opacity: 1, duration: 1.6, ease: "power2.out" },
            0
          )
          .fromTo(
            '[data-intro="logo"]',
            { opacity: 0, scale: 0.7 },
            { opacity: 1, scale: 1, duration: 1, ease: "back.out(1.4)" },
            0.1
          )
          .from(
            "[data-logo-mark]",
            { opacity: 0, scale: 0.88, duration: 0.8 },
            0.35
          )
          .fromTo(
            '[data-intro="card"]',
            { opacity: 0, y: 28 },
            {
              opacity: 1,
              y: 0,
              duration: INTRO_CARD_DURATION,
              clearProps: "transform",
            },
            INTRO_CARD_AT
          )
          .fromTo(
            '[data-intro="note"]',
            { opacity: 0 },
            { opacity: 1, duration: 0.8, ease: "power2.out" },
            INTRO_CARD_AT + 0.6
          )

        // Ambiance : un anneau doré s'échappe du médaillon, la lueur respire.
        gsap.fromTo(
          "[data-halo]",
          { opacity: 0.5, scale: 1 },
          {
            opacity: 0,
            scale: 1.6,
            duration: 2.6,
            ease: "power1.out",
            repeat: -1,
            repeatDelay: 1.4,
            delay: 1.2,
          }
        )
        gsap.to("[data-glow]", {
          opacity: 0.7,
          duration: 4.5,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
          delay: 2.2,
        })
      })

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set("[data-intro], [data-glow]", { opacity: 1 })
      })

      return () => mm.revert()
    },
    { scope }
  )

  return (
    <main ref={scope} className={cn("relative isolate", className)}>
      <div
        data-glow
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,color-mix(in_oklab,var(--color-lux-gold)_12%,transparent),transparent)] opacity-0"
      />
      {children}
    </main>
  )
}
