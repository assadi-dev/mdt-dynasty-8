import { ArrowLeft } from "lucide-react"
import Link from "next/link"

import { Eyebrow } from "@/app/(public)/catalog/components/eyebrow"
import { CATALOG } from "@/constants/catalog"
import { APP_PAGES } from "@/core/page-and-routes"

const TEXTS = CATALOG.property.notFound

// « Bien introuvable » : la page d'un id mal formé ou inconnu, d'un bien supprimé, hors ligne ou sans photo — **le même
// contenu pour tous ces cas**, sans aucune donnée du bien (ni photo, ni nom) : rien ne laisse deviner qu'il existe hors
// du catalogue. Rendue par `not-found.tsx` (le serveur a appelé `notFound()`, réponse 404 `noindex`) et par
// `PropertyPageClient` quand la relecture d'une fiche ouverte répond 404 (le bien vient d'être retiré du catalogue).
// Sans hook : utilisable côté serveur comme côté client. La navbar et le pied de page viennent du layout `(catalog)`.
export function PropertyNotFound() {
  return (
    <main
      data-catalog-not-found
      className="flex min-h-svh items-center bg-background pt-36 pb-24 lg:pt-44 lg:pb-32"
    >
      <div className="mx-auto flex w-full max-w-360 flex-col items-start gap-6 px-4 sm:px-6 md:px-10 xl:px-16">
        <Eyebrow rule="left">{TEXTS.eyebrow}</Eyebrow>
        <h1 className="flex flex-wrap items-end gap-x-4 font-lux text-foreground">
          <span className="text-[40px] leading-[1.1] font-light sm:text-[52px]">
            {TEXTS.title}
          </span>{" "}
          <span className="text-[42px] leading-[1.1] font-medium text-gold italic sm:text-[54px]">
            {TEXTS.accent}
          </span>
        </h1>
        <p className="max-w-[520px] font-lux-body text-[14.5px] leading-[1.7] text-muted-foreground">
          {TEXTS.description}
        </p>
        <Link
          href={APP_PAGES.catalogProperties.path}
          className="mt-2 inline-flex min-h-11 items-center gap-2.5 rounded-full border border-primary/40 bg-primary/12 px-6 font-lux-body text-[13px] font-medium tracking-[0.04em] text-foreground transition-colors hover:bg-primary/25 focus-visible:shadow-lux-focus focus-visible:outline-none motion-reduce:transition-none"
        >
          <ArrowLeft aria-hidden className="size-4 text-gold-soft" />
          {TEXTS.back}
        </Link>
      </div>
    </main>
  )
}
