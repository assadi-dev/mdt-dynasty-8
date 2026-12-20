"use client"

import {
  AwardIcon,
  ClockIcon,
  ImagesIcon,
  MailIcon,
  PhoneIcon,
  XIcon,
} from "lucide-react"
import { useState } from "react"

import {
  DetailField,
  DetailSection,
} from "@/components/shared/DetailPanel/detail-section"
import {
  DialogClose,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { CATALOG } from "@/constants/catalog"
import { MODAL } from "@/constants/modal"
import { NotFound } from "@/core/http/http-errors"
import type { PublicDecorator } from "@/features/decorators/dto/schema"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import { useModalController } from "@/hooks/use-modal-controller"
import { toFullName, toInitials } from "@/lib/full-name"

import { useFetchCatalogDecorator } from "../../hooks/use-fetch-catalog-decorator"
import { catalogWorksWindow } from "./decorator-works-modal"

const TEXTS = CATALOG.decoratorsPage.detail

const COPY_ERROR = TEXTS.error.copy

// Le portrait du haut de la fenêtre : la photo remplit le cadre, calée sur le haut (les portraits sont verticaux : le
// visage reste dans le cadre, plus bas on rogne le buste) ; sans photo, ou si elle ne charge pas, les initiales en grand,
// comme derrière la carte. Un dégradé foncit vers le bas pour que le nom se lise sur n'importe quelle photo.
function DecoratorPortrait({ decorator }: { decorator: PublicDecorator }) {
  // L'adresse qui n'a pas pu se charger : les initiales reviennent. Une autre adresse (une nouvelle photo) retente.
  const [failedUrl, setFailedUrl] = useState<string>()
  const photoUrl =
    decorator.photoUrl && decorator.photoUrl !== failedUrl
      ? decorator.photoUrl
      : null

  return (
    <>
      {photoUrl ? (
        // Image du navigateur (adresse de la route des médias) : `next/image` n'a rien à optimiser ici.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={photoUrl}
          src={photoUrl}
          alt=""
          draggable={false}
          onError={() => setFailedUrl(photoUrl)}
          className="absolute inset-0 size-full object-cover object-top"
        />
      ) : (
        <span
          aria-hidden="true"
          className="absolute inset-0 grid place-items-center pb-16 font-lux text-[96px] font-light text-gold/60"
        >
          {toInitials(decorator)}
        </span>
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-b from-background/25 via-transparent via-40% to-card"
      />
    </>
  )
}

// Les réglages de la fenêtre d'un décorateur, pour `useModalController().open()`. Largeur `md` (448 px) ; le portrait
// remplit le haut jusqu'aux bords (pas de marge), et la fenêtre défile si l'écran est trop court pour la fiche.
export function decoratorDetailWindow(decorator: PublicDecorator) {
  return {
    size: "md" as const,
    components: <DecoratorDetailModal decorator={decorator} />,
    contentClassName: "max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0",
  }
}

// La fenêtre d'un décorateur de la page publique `/decorators`, ouverte au clic sur sa carte : son portrait en grand (nom
// « Prénom Nom » en Cormorant, style en italique or, comme sa carte), puis ses coordonnées (téléphone, email, copiables) et
// son savoir-faire (expérience, temps de création moyen). Les sections sont celles du panneau de la page Décorateurs du
// back-office (`DetailSection`, `DetailField`).
//
// Ce que la carte montre (nom, style, photo) vient de la liste : le haut s'affiche tout de suite. Les coordonnées et le
// savoir-faire sont lus à l'ouverture (`GET /api/v1/decorator/[id]/catalog`, publique) : ni la liste ni le HTML préchargé de
// la page n'en portent. En attendant, un squelette ; en cas de panne, un message et « Réessayer » ; un décorateur retiré
// entre-temps (404) n'a plus rien à relire.
export function DecoratorDetailModal({
  decorator,
}: {
  decorator: PublicDecorator
}) {
  const copy = useCopyToClipboard()
  const { open } = useModalController()
  const { data, error, isError, refetch } = useFetchCatalogDecorator(
    decorator.id
  )

  return (
    <>
      <header className="dark relative flex h-80 flex-col justify-between overflow-hidden bg-secondary">
        <DecoratorPortrait decorator={decorator} />
        <div className="relative flex justify-end p-3">
          <DialogClose
            render={
              <button
                type="button"
                aria-label={MODAL.button.close}
                className="grid size-[30px] cursor-pointer place-items-center rounded-full bg-background/65 text-foreground outline-none hover:bg-background/85 focus-visible:shadow-lux-focus"
              />
            }
          >
            <XIcon aria-hidden="true" className="size-3.5" />
          </DialogClose>
        </div>
        <div className="relative flex flex-col gap-1 px-[18px] pb-4">
          <DialogTitle className="font-lux text-[30px] leading-8 font-medium wrap-break-word text-foreground">
            {toFullName(decorator)}
          </DialogTitle>
          {decorator.decorationType ? (
            <DialogDescription className="font-lux text-[16px] leading-5 text-gold-soft italic">
              {decorator.decorationType}
            </DialogDescription>
          ) : null}
        </div>
      </header>

      {data ? (
        <>
          <DetailSection title={TEXTS.contact}>
            <DetailField
              icon={PhoneIcon}
              label={TEXTS.phone}
              value={data.phone}
              noValue={TEXTS.noValue}
              copyLabel={TEXTS.copyPhone}
              onCopy={(value) =>
                copy(value, {
                  success: TEXTS.success.copyPhone,
                  error: COPY_ERROR,
                })
              }
            />
            <DetailField
              icon={MailIcon}
              label={TEXTS.email}
              value={data.email}
              noValue={TEXTS.noValue}
              copyLabel={TEXTS.copyEmail}
              onCopy={(value) =>
                copy(value, {
                  success: TEXTS.success.copyEmail,
                  error: COPY_ERROR,
                })
              }
            />
          </DetailSection>
          <DetailSection title={TEXTS.craft}>
            <DetailField
              icon={AwardIcon}
              label={TEXTS.experience}
              value={data.experience}
              noValue={TEXTS.noValue}
            />
            <DetailField
              icon={ClockIcon}
              label={TEXTS.averageCreationTime}
              value={data.averageCreationTime}
              noValue={TEXTS.noValue}
            />
          </DetailSection>
          <div className="border-t border-foreground/12 px-[18px] py-4">
            {/* Grisé sans réalisation : il n'y a rien à ouvrir. */}
            <Button
              type="button"
              variant={data.works.length > 0 ? "default" : "secondary"}
              disabled={data.works.length === 0}
              onClick={() =>
                open(
                  catalogWorksWindow(decorator, () =>
                    open(decoratorDetailWindow(decorator))
                  )
                )
              }
              className="w-full"
            >
              <ImagesIcon aria-hidden="true" />
              {TEXTS.works}
            </Button>
          </div>
        </>
      ) : isError ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 border-t border-foreground/12 px-6 py-8 text-center"
        >
          <p className="text-sm text-fg-2">
            {error instanceof NotFound ? TEXTS.notFound : TEXTS.loadError}
          </p>
          {error instanceof NotFound ? null : (
            <Button
              type="button"
              variant="outline"
              onClick={() => refetch()}
              className="h-9 rounded-md border-line bg-transparent px-4 text-gold hover:bg-tint/12 hover:text-gold-soft dark:border-line dark:bg-transparent dark:hover:bg-tint/12"
            >
              {TEXTS.retry}
            </Button>
          )}
        </div>
      ) : (
        <div
          role="status"
          aria-label={TEXTS.loading}
          className="flex flex-col gap-3 border-t border-foreground/12 px-[18px] py-[13px]"
        >
          <Skeleton className="h-10 w-full bg-foreground/8" />
          <Skeleton className="h-10 w-full bg-foreground/8" />
          <Skeleton className="h-10 w-full bg-foreground/8" />
        </div>
      )}
    </>
  )
}
