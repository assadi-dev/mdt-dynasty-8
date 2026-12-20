"use client"

import { DecoratorCard } from "@/app/(public)/catalog/components/decorator-card"
import { RevealOnView } from "@/app/(public)/catalog/components/reveal-on-view"
import { VISIBLE_WITHOUT_JS } from "@/app/(public)/catalog/lib/visible-without-js"
import { ListError } from "@/components/shared/ListStates/list-states"
import { RevealItem } from "@/components/shared/Motion/reveal"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel"
import { CATALOG } from "@/constants/catalog"

import { useFetchLatestDecorators } from "../../hooks/use-fetch-latest-decorators"
import { DecoratorsCta } from "./decorators-cta"
import { DecoratorsEmpty } from "./decorators-empty"
import { DecoratorsIntro } from "./decorators-intro"
import { DecoratorsSkeleton } from "./decorators-skeleton"

// Défilement libre au doigt et à la souris ; les flèches avancent d'une carte. La piste a la marge de droite du contenu
// (`pr-…`) : au bout du défilement, la dernière carte n'est pas collée au bord de l'écran.
const CAROUSEL_OPTIONS = { align: "start", dragFree: true } as const

// Les cartes montent depuis le bas (56 px) en fondu, à 0,1 s l'une de l'autre, quand la piste arrive à l'écran. Chacune est un
// `RevealItem` dans sa diapositive : l'élément animé n'est pas la diapositive elle-même, dont Embla mesure la place.
const RISE = { y: 56 }
const CASCADE_STAGGER = 0.1
const TRIGGER_AT = 0.75

// Le contenu de la section « Les signatures » (maquette `hSAsy`, notes `IJTeJ`) : l'intro à gauche (360 de large), puis la
// piste des portraits, **un carrousel shadcn (Embla)** qui déborde à droite jusqu'au bord de l'écran. Les décorateurs
// viennent du hook `useFetchLatestDecorators`, sans que le contenu sache s'ils sont fictifs ou réels. On l'utilise par
// `DecoratorsSection`, qui les précharge et peut la désactiver.
//
// Le `Carousel` enveloppe toute la rangée (l'intro **et** la piste) : les flèches de l'intro, hors de la piste, le lisent par
// `useCarousel`. Seule `CarouselContent` est la fenêtre qui défile. La marge de gauche est celle du contenu de la page
// (64 px, centrée au-delà de 1440), sans marge à droite : la piste sort de l'écran.
//
// - **Chargement** : le squelette de la piste (rare : la section précharge les décorateurs côté serveur) ;
// - **Erreur** (rien en cache) : le message et « Réessayer » ;
// - **Aucun décorateur** : l'état vide (`DecoratorsEmpty`), sous l'intro qui reste.
export function DecoratorsContent() {
  const { data, isPending, isError, refetch } = useFetchLatestDecorators()

  return (
    <section
      id={CATALOG.decorators.id}
      aria-busy={isPending}
      className="scroll-mt-24 overflow-hidden bg-background py-20 lg:pt-26 lg:pb-27.5"
    >
      <Carousel
        opts={CAROUSEL_OPTIONS}
        aria-label={CATALOG.decorators.carousel}
        className="flex flex-col gap-12 pl-6 md:pl-10 lg:flex-row lg:gap-14 xl:pl-[max(4rem,calc((100%-90rem)/2+4rem))]"
      >
        <DecoratorsIntro />

        <div className="min-w-0 flex-1">
          {data && data.length > 0 ? (
            <RevealOnView stagger={CASCADE_STAGGER} triggerAt={TRIGGER_AT}>
              <CarouselContent className="-ml-6 pr-6 md:pr-10 xl:pr-16">
                {data.map((decorator) => (
                  <CarouselItem key={decorator.id} className="basis-auto pl-6">
                    <RevealItem
                      staggered
                      from={RISE}
                      className={VISIBLE_WITHOUT_JS}
                    >
                      <DecoratorCard decorator={decorator} />
                    </RevealItem>
                  </CarouselItem>
                ))}
              </CarouselContent>
            </RevealOnView>
          ) : (
            // Les états sans piste ont la marge de droite que la piste n'a pas.
            <div className="pr-6 md:pr-10 xl:pr-16">
              {data ? (
                <DecoratorsEmpty />
              ) : isError ? (
                <ListError onRetry={() => void refetch()} />
              ) : (
                <DecoratorsSkeleton />
              )}
            </div>
          )}
        </div>

        {/* Sous 380 px seulement : le bouton que l'intro n'a pas la place d'afficher à côté des flèches. C'est ce bloc
            qu'on masque, pas la cascade : un enfant vide de la colonne garderait son écart (et, en rangée, sa place). */}
        <div className="hidden pr-6 text-center max-[380px]:block">
          <RevealOnView triggerAt={TRIGGER_AT}>
            <RevealItem from={RISE} className={VISIBLE_WITHOUT_JS}>
              <DecoratorsCta />
            </RevealItem>
          </RevealOnView>
        </div>
      </Carousel>
    </section>
  )
}
