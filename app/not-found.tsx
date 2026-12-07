import { ArrowLeft, ArrowRight } from "lucide-react"
import type { Metadata } from "next"

import {
  NotFoundLink,
  NotFoundScreen,
} from "@/app/(public)/catalog/components/not-found-screen"
import { CATALOG } from "@/constants/catalog"
import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

const TEXTS = CATALOG.notFound

export function generateMetadata(): Metadata {
  return generateTitleMetadata({ title: TEXTS.pageTitle })
}

// La 404 de tout le site : une adresse qu'aucune route ne sert, et tout `notFound()` sans `not-found.tsx` plus proche.
// Réponse 404, `noindex` ajouté par Next. Sans la navbar ni le pied de page du catalogue (des composants client, que
// Next chargerait alors sur toutes les pages, back-office compris) : deux liens pour repartir.
export default function NotFound() {
  return (
    <NotFoundScreen
      eyebrow={TEXTS.eyebrow}
      title={TEXTS.title}
      accent={TEXTS.accent}
      description={TEXTS.description}
    >
      <NotFoundLink href={APP_PAGES.catalog.path}>
        <ArrowLeft aria-hidden className="size-4 text-gold-soft" />
        {TEXTS.home}
      </NotFoundLink>
      <NotFoundLink href={APP_PAGES.catalogProperties.path}>
        {TEXTS.properties}
        <ArrowRight aria-hidden className="size-4 text-gold-soft" />
      </NotFoundLink>
    </NotFoundScreen>
  )
}
