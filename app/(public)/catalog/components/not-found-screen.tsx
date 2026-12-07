import Link from "next/link"
import type { ComponentProps, ReactNode } from "react"

import { Eyebrow } from "./eyebrow"

// L'écran d'une adresse qui ne mène à rien : une eyebrow, un titre en deux tons, un texte, puis les liens pour repartir
// (`NotFoundLink`). Partagé par la fiche d'un bien introuvable et par la 404 du site (`app/not-found.tsx`).
// **Sans hook ni composant client** : Next charge ce que la 404 racine importe sur toutes les pages de l'app.
export function NotFoundScreen({
  eyebrow,
  title,
  accent,
  description,
  children,
}: {
  eyebrow: string
  title: string
  accent: string
  description: string
  children: ReactNode
}) {
  return (
    <main
      data-catalog-not-found
      className="flex min-h-svh items-center bg-background pt-36 pb-24 lg:pt-44 lg:pb-32"
    >
      <div className="mx-auto flex w-full max-w-360 flex-col items-start gap-6 px-4 sm:px-6 md:px-10 xl:px-16">
        <Eyebrow rule="left">{eyebrow}</Eyebrow>
        <h1 className="flex flex-wrap items-end gap-x-4 font-lux text-foreground">
          <span className="text-[40px] leading-[1.1] font-light sm:text-[52px]">
            {title}
          </span>{" "}
          <span className="text-[42px] leading-[1.1] font-medium text-gold italic sm:text-[54px]">
            {accent}
          </span>
        </h1>
        <p className="max-w-[520px] font-lux-body text-[14.5px] leading-[1.7] text-muted-foreground">
          {description}
        </p>
        <div className="mt-2 flex flex-wrap gap-3">{children}</div>
      </div>
    </main>
  )
}

export function NotFoundLink(
  props: Omit<ComponentProps<typeof Link>, "className">
) {
  return (
    <Link
      {...props}
      className="inline-flex min-h-11 items-center gap-2.5 rounded-full border border-tint/40 bg-tint/12 px-6 font-lux-body text-[13px] font-medium tracking-[0.04em] text-foreground transition-colors hover:bg-tint/25 focus-visible:shadow-lux-focus focus-visible:outline-none motion-reduce:transition-none"
    />
  )
}
