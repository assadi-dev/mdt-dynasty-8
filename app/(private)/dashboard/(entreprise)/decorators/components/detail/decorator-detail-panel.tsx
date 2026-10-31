"use client"

import {
  AwardIcon,
  ClockIcon,
  MailIcon,
  PaintbrushIcon,
  PencilIcon,
  PhoneIcon,
  Trash2Icon,
} from "lucide-react"
import { motion, useIsPresent, useReducedMotion } from "motion/react"
import { useEffect, useRef, useState } from "react"

import {
  DetailField,
  DetailSection,
} from "@/components/shared/DetailPanel/detail-section"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { DECORATOR } from "@/constants/decorator"
import { NotFound } from "@/core/http/http-errors"
import type { Decorator } from "@/features/decorators/dto/schema"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import { EASE_OUT } from "@/lib/animation"
import { toFullName } from "@/lib/full-name"

import { DECORATOR_PANEL_ID } from "../../hooks/use-decorator-panel"
import type { DecoratorRowActions } from "../../hooks/use-decorator-row-actions"
import { useFetchDecorator } from "../../hooks/use-fetch-decorator"
import type { DecoratorAbilities } from "../../types/decorator"
import {
  DecoratorDetailClose,
  DecoratorDetailHeader,
} from "./decorator-detail-header"

const PANEL_WIDTH = 360
const PANEL_GAP = 24
const DURATION = 0.35

const PANEL =
  "w-full overflow-hidden rounded-2xl border border-lux-gold/20 bg-lux-surface-1 text-lux-cream outline-none"

// Le panneau de détail d'un décorateur (360 px), à droite du tableau, comme celui des Employés. Il n'existe
// qu'à partir de `sm`. Il lit la fiche (`useFetchDecorator`), avec la ligne de la liste en attendant
// (`placeholder`). Coordonnées (téléphone et email, copiables), puis la décoration (expérience, temps de
// création moyen, type de décoration en texte entier). Échap et la croix le ferment. La pastille « Changer la
// photo » du portrait (`decorator:update-photo`) ouvre la fenêtre de recadrage ; le pied propose « Modifier la
// fiche » (`decorator:update`, la fenêtre en trois étapes) et « Supprimer le décorateur » (`decorator:delete`,
// la confirmation, puis le panneau se ferme).
//
// Il entre et sort en changeant de largeur, avec un fondu : le tableau, qui prend la place restante,
// s'élargit et se rétrécit en même temps. À rendre sous `AnimatePresence` (la sortie). Une fois sorti, il
// garde la dernière fiche affichée et ne relit rien.
export function DecoratorDetailPanel({
  id,
  placeholder,
  abilities,
  actions,
  autoFocus,
  onClose,
}: {
  id: string
  placeholder?: Decorator
  abilities: DecoratorAbilities
  actions: Pick<DecoratorRowActions, "edit" | "changePhoto" | "remove">
  // Ouvert par l'utilisateur : le panneau prend le focus (le navigateur le fait défiler en vue).
  autoFocus: boolean
  onClose: () => void
}) {
  const isPresent = useIsPresent()
  const { data, error, isError, refetch } = useFetchDecorator(
    id,
    placeholder,
    isPresent
  )
  // La dernière fiche affichée, pour la sortie (état ajusté pendant le rendu, comme le préconise React).
  const [lastShown, setLastShown] = useState<Decorator>()
  if (data && data !== lastShown) setLastShown(data)
  const decorator = data ?? (isPresent ? undefined : lastShown)

  const copy = useCopyToClipboard()
  const ref = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (autoFocus) ref.current?.focus()
  }, [id, autoFocus])

  const copyValue = (value: string, success: string) =>
    copy(value, { success, error: DECORATOR.error.copy })

  const hidden = { width: 0, opacity: 0 }
  const shown = { width: PANEL_WIDTH + PANEL_GAP, opacity: 1 }

  return (
    <motion.div
      initial={hidden}
      animate={shown}
      exit={hidden}
      transition={{
        default: { duration: reduceMotion ? 0 : DURATION, ease: EASE_OUT },
        opacity: { duration: 0.25, ease: EASE_OUT },
      }}
      className="sticky top-6 shrink-0 overflow-hidden"
    >
      <div className="w-[384px] pl-6">
        <aside
          ref={ref}
          id={DECORATOR_PANEL_ID}
          tabIndex={-1}
          aria-label={
            decorator
              ? `${DECORATOR.detail.panelLabel} ${toFullName(decorator)}`
              : DECORATOR.detail.loading
          }
          aria-busy={!decorator && !isError}
          onKeyDown={(event) => {
            if (event.key === "Escape") onClose()
          }}
          className={PANEL}
        >
          {decorator ? (
            <>
              <DecoratorDetailHeader
                decorator={decorator}
                onClose={onClose}
                onChangePhoto={
                  abilities.canUpdatePhoto
                    ? () => actions.changePhoto(decorator)
                    : undefined
                }
              />
              <DetailSection title={DECORATOR.detail.contact}>
                <DetailField
                  icon={PhoneIcon}
                  label={DECORATOR.detail.phone}
                  value={decorator.phone}
                  noValue={DECORATOR.noValue}
                  copyLabel={DECORATOR.detail.copyPhone}
                  onCopy={(value) =>
                    copyValue(value, DECORATOR.success.copyPhone)
                  }
                />
                <DetailField
                  icon={MailIcon}
                  label={DECORATOR.detail.email}
                  value={decorator.email}
                  noValue={DECORATOR.noValue}
                  copyLabel={DECORATOR.detail.copyEmail}
                  onCopy={(value) =>
                    copyValue(value, DECORATOR.success.copyEmail)
                  }
                />
              </DetailSection>
              <DetailSection title={DECORATOR.detail.decoration}>
                <DetailField
                  icon={AwardIcon}
                  label={DECORATOR.detail.experience}
                  value={decorator.experience}
                  noValue={DECORATOR.noValue}
                />
                <DetailField
                  icon={ClockIcon}
                  label={DECORATOR.detail.averageCreationTime}
                  value={decorator.averageCreationTime}
                  noValue={DECORATOR.noValue}
                />
                <DetailField
                  icon={PaintbrushIcon}
                  label={DECORATOR.detail.decorationType}
                  value={decorator.decorationType}
                  noValue={DECORATOR.noValue}
                  multiline
                />
              </DetailSection>
              {abilities.canUpdate || abilities.canDelete ? (
                <footer className="flex flex-col gap-2 px-[18px] pt-3 pb-4">
                  {abilities.canUpdate ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => actions.edit(decorator)}
                      className="h-[38px] w-full gap-2 rounded-[9px] border-lux-gold/50 bg-transparent text-[12.5px] font-bold text-lux-gold hover:bg-lux-gold/12 hover:text-lux-gold-soft dark:border-lux-gold/50 dark:bg-transparent dark:hover:bg-lux-gold/12"
                    >
                      <PencilIcon aria-hidden="true" className="size-3.5" />
                      {DECORATOR.detail.edit}
                    </Button>
                  ) : null}
                  {abilities.canDelete ? (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => actions.remove(decorator, onClose)}
                      className="h-8 w-full gap-2 rounded-[9px] text-[12px] font-semibold text-lux-alert-soft/65 hover:bg-lux-alert/12 hover:text-lux-alert-soft"
                    >
                      <Trash2Icon aria-hidden="true" className="size-[13px]" />
                      {DECORATOR.detail.delete}
                    </Button>
                  ) : null}
                </footer>
              ) : null}
            </>
          ) : isError ? (
            <div
              role="alert"
              className="flex flex-col items-center gap-3 px-6 py-12 text-center"
            >
              <p className="text-sm text-lux-text-soft">
                {error instanceof NotFound
                  ? DECORATOR.detail.notFound
                  : DECORATOR.detail.error}
              </p>
              {error instanceof NotFound ? null : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => refetch()}
                  className="h-9 rounded-md border-lux-gold/50 bg-transparent px-4 text-lux-gold hover:bg-lux-gold/12 hover:text-lux-gold-soft dark:border-lux-gold/50 dark:bg-transparent dark:hover:bg-lux-gold/12"
                >
                  {DECORATOR.detail.retry}
                </Button>
              )}
              <DecoratorDetailClose onClose={onClose} />
            </div>
          ) : (
            <div className="flex flex-col gap-4 p-[18px]">
              <div className="flex justify-end">
                <DecoratorDetailClose onClose={onClose} />
              </div>
              <Skeleton className="h-6 w-2/3 bg-lux-cream/12" />
              <Skeleton className="h-10 w-full bg-lux-cream/8" />
              <Skeleton className="h-10 w-full bg-lux-cream/8" />
              <Skeleton className="h-9 w-full bg-lux-cream/8" />
            </div>
          )}
        </aside>
      </div>
    </motion.div>
  )
}
