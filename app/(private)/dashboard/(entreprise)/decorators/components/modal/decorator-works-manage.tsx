"use client"

import { ArrowLeftIcon } from "lucide-react"
import { useState } from "react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { AvatarModalHeader } from "@/components/shared/Modals/avatar-modal-header"
import { Button } from "@/components/ui/button"
import { DECORATOR } from "@/constants/decorator"
import type { Decorator } from "@/features/decorators/dto/schema"
import { toFullName } from "@/lib/full-name"

import { useFetchDecoratorWorks } from "../../hooks/use-fetch-decorator-works"
import { DecoratorWorksForm } from "../form/decorator-works-form"

// « Gérer les images », dans la fenêtre de la fiche : un en-tête compact, puis le formulaire. La liste est relue à
// l'arrivée avant d'être modifiable, car l'enregistrement la remplace en entier.
export function DecoratorWorksManage({
  decorator,
  onBack,
}: {
  decorator: Decorator
  onBack: () => void
}) {
  const { data, error, refetch, isFetchedAfterMount, isFetching } =
    useFetchDecoratorWorks(decorator.id, { fresh: true })
  const name = toFullName(decorator)

  return (
    <>
      <div className="flex items-center gap-3 px-5 pt-[18px] pb-3.5">
        <div className="min-w-0 flex-1">
          <AvatarModalHeader
            fullName={name}
            src={decorator.photoUrl}
            title={DECORATOR.works.manage.title}
            description={name}
          />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onBack}
          // La vue a remplacé celle qui portait le focus : il reste dans la fenêtre.
          autoFocus
          aria-label={DECORATOR.works.manage.back}
          title={DECORATOR.works.manage.back}
          className="text-muted-foreground hover:bg-foreground/8 hover:text-foreground dark:hover:bg-foreground/8"
        >
          <ArrowLeftIcon aria-hidden="true" />
        </Button>
      </div>

      <ManageBody
        isReading={!isFetchedAfterMount || isFetching}
        error={error}
        onRetry={() => refetch()}
      >
        {data ? (
          <DecoratorWorksForm
            decoratorId={decorator.id}
            works={data}
            onClose={onBack}
          />
        ) : null}
      </ManageBody>
    </>
  )
}

// Tant que la liste n'est pas relue, ou si la relecture échoue : pas de formulaire. Une fois monté, il le reste
// (les relectures suivantes ne le font pas disparaître).
function ManageBody({
  isReading,
  error,
  onRetry,
  children,
}: {
  isReading: boolean
  error: Error | null
  onRetry: () => void
  children: React.ReactNode
}) {
  const [isReady, setReady] = useState(false)
  if (!isReady && !isReading && !error && children) setReady(true)
  if (isReady) return children

  if (error && !isReading) {
    return (
      <div
        role="alert"
        className="flex flex-1 flex-col items-center justify-center gap-3 px-6 pt-4 pb-10 text-center"
      >
        <p className="text-sm text-fg-2">{DECORATOR.works.error}</p>
        <Button type="button" variant="outline" onClick={onRetry}>
          {DECORATOR.works.retry}
        </Button>
      </div>
    )
  }
  return (
    <div
      role="status"
      aria-label={DECORATOR.works.loading}
      className="grid flex-1 place-items-center pt-6 pb-12"
    >
      <LoaderSpinner />
    </div>
  )
}
