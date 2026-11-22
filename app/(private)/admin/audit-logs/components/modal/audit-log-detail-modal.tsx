"use client"

import { TriangleAlertIcon } from "lucide-react"
import Link from "next/link"

import {
  categoryMetaOf,
  isDeletion,
} from "@/components/shared/AuditLog/audit-log-meta"
import { PersonAvatar } from "@/components/shared/Avatars/person-avatar"
import { CustomFormModalContent } from "@/components/shared/Modals/custom-form-modal-content"
import { IconModalHeader } from "@/components/shared/Modals/icon-modal-header"
import { SheetGrabber } from "@/components/shared/Modals/mobile-sheet"
import { Button, buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { AUDIT_LOG } from "@/constants/audit-log"
import type { AuditLog } from "@/features/audit/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { toFullName, toInitials } from "@/lib/full-name"
import { cn } from "@/lib/utils"

import { useFetchAuditLog } from "../../hooks/use-fetch-audit-log"
import { formatLogDateTime, targetHref } from "../../services/audit-logs.utils"
import { AuditLogDetailBody } from "./audit-log-detail-body"

const CARD =
  "flex min-w-0 flex-1 flex-col gap-1.5 rounded-xl border border-lux-cream/12 bg-lux-surface-2 p-3"
const CARD_TITLE =
  "text-[11px] font-semibold tracking-widest text-lux-text-dim uppercase"

// Les deux cartes qui ouvrent le corps : l'auteur (avatar, nom, grade ; « Système » sans employé) et la cible, **telle qu'elle était à
// l'instant de l'action** (jamais relue : la fiche a pu être renommée ou supprimée depuis).
function AuthorAndTarget({ log }: { log: AuditLog }) {
  const { author } = log
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <div className={CARD}>
        <span className={CARD_TITLE}>{AUDIT_LOG.detail.author}</span>
        {author ? (
          <div className="flex min-w-0 items-center gap-2.5">
            <PersonAvatar
              src={author.photoUrl}
              initials={toInitials(author)}
              className="size-8"
              fallbackClassName="text-[11px]"
            />
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-[13px] font-semibold text-lux-cream">
                {toFullName(author)}
              </span>
              {author.role ? (
                <span className="truncate text-[11.5px] text-lux-text-soft">
                  {author.role}
                </span>
              ) : null}
            </div>
          </div>
        ) : (
          <span className="text-[13px] text-lux-text-soft">
            {AUDIT_LOG.system}
          </span>
        )}
      </div>
      <div className={CARD}>
        <span className={CARD_TITLE}>{AUDIT_LOG.detail.target}</span>
        <span className="text-[13px] font-semibold break-words text-lux-cream">
          {log.target.label ?? AUDIT_LOG.detail.noTarget}
        </span>
      </div>
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div
      role="status"
      aria-label={AUDIT_LOG.detail.loading}
      className="flex flex-col gap-2"
    >
      <Skeleton className="h-4 w-32 bg-lux-cream/8" />
      <Skeleton className="h-16 w-full rounded-xl bg-lux-cream/8" />
      <Skeleton className="h-16 w-full rounded-xl bg-lux-cream/8" />
    </div>
  )
}

// La fenêtre de détail d'une ligne du journal (maquette `journal-audit-detail`) : en-tête fixe (médaillon, titre, « Cible · date à
// heure »), corps qui défile (l'auteur, la cible, puis ce que l'action a changé, saisi ou supprimé), pied fixe (« Fermer » et, pour un
// client ou un bien, l'ouverture de sa fiche). Une fenêtre et non un panneau latéral : le journal se consulte aussi sur mobile, où elle
// se pose en feuille du bas (`MOBILE_SHEET_CLASS`, passé par `useAuditLogDetailModal`). Le détail (`data`) se charge à l'ouverture, par
// identifiant : la liste n'en porte que de quoi dessiner la ligne.
export function AuditLogDetailModal({ log }: { log: AuditLog }) {
  const { close } = useModalController()
  const detail = useFetchAuditLog(log.id)
  const { icon } = categoryMetaOf(log.category)
  const deletion = isDeletion(log.action)
  // Une fiche supprimée est archivée : pas de lien vers elle.
  const href = deletion ? null : targetHref(log.resource, log.target.id)
  const openLabel =
    log.resource === "client"
      ? AUDIT_LOG.detail.open.client
      : AUDIT_LOG.detail.open.property

  return (
    <>
      <SheetGrabber />
      <CustomFormModalContent
        header={
          <IconModalHeader
            icon={icon}
            tone={deletion ? "destructive" : "default"}
            title={log.title}
            description={`${log.target.label ?? AUDIT_LOG.detail.noTarget} · ${formatLogDateTime(log.createdAt)}`}
          />
        }
      >
        <div className="flex flex-col gap-4 sm:min-h-0 sm:overflow-y-auto sm:pr-1">
          <AuthorAndTarget log={log} />
          {detail.isPending ? (
            <DetailSkeleton />
          ) : detail.isError ? (
            <div
              role="alert"
              className="flex flex-col items-center gap-3 rounded-xl border border-lux-cream/12 bg-lux-surface-2 px-4 py-8 text-center"
            >
              <TriangleAlertIcon
                aria-hidden="true"
                className="size-5 text-lux-alert-soft"
              />
              <p className="text-[13px] text-lux-text-soft">
                {AUDIT_LOG.detail.error}
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => detail.refetch()}
              >
                {AUDIT_LOG.detail.retry}
              </Button>
            </div>
          ) : (
            <AuditLogDetailBody detail={detail.data} />
          )}
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={close}>
            {AUDIT_LOG.detail.close}
          </Button>
          {href ? (
            <Link
              href={href}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "border-lux-gold/50 text-lux-gold hover:bg-lux-gold/12 hover:text-lux-gold-soft"
              )}
            >
              {openLabel}
            </Link>
          ) : null}
        </div>
      </CustomFormModalContent>
    </>
  )
}
