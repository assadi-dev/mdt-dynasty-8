"use client"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { LINK } from "@/constants/link"
import type { Link } from "@/features/links/dto/schema"

import { useLinkMutation } from "../../hooks/use-link-mutation"
import { toDeleteTitle, toDisplayUrl } from "../../services/links.utils"

// Au-delà, la liste des titres se résume en « + N autres ».
const LISTED_LINKS = 5

// Contenu de la confirmation de suppression, à ouvrir avec `role: "alertdialog"`. Pour un lien
// (menu de la carte) comme pour plusieurs (sélection) : elle reçoit une liste. Un lien passe par
// `remove`, plusieurs par `removeMany` (deux routes). `onDeleted` : ce que la page fait ensuite
// (vider la sélection). Le toast part de la mutation ; `mutateAsync` lève en cas d'échec, la
// fenêtre reste alors ouverte.
export function DeleteLinksModal({
  links,
  onDeleted,
}: {
  links: Link[]
  onDeleted?: () => void
}) {
  const { remove, removeMany } = useLinkMutation()
  const listed = links.slice(0, LISTED_LINKS)
  const hidden = links.length - listed.length
  const [first] = links

  async function confirm() {
    if (links.length === 1) await remove.mutateAsync(first.id)
    else await removeMany.mutateAsync(links.map((link) => link.id))
    onDeleted?.()
  }

  return (
    <ConfirmModalContent
      tone="destructive"
      title={toDeleteTitle(links.length)}
      description={
        links.length > 1
          ? links.some((link) => link.isPublic)
            ? LINK.dialog.deleteManyPublicDescription
            : LINK.dialog.deleteManyDescription
          : first.isPublic
            ? LINK.dialog.deletePublicDescription
            : LINK.dialog.deleteDescription
      }
      confirmLabel={LINK.button.delete}
      pendingLabel={LINK.button.deleting}
      onConfirm={confirm}
    >
      <ul className="flex min-w-0 flex-col gap-1.5 rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm">
        {listed.map((link) => (
          <li key={link.id} className="flex min-w-0 flex-col gap-0.5">
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate font-medium text-lux-text-soft">
                {link.title}
              </span>
              {link.isPublic ? (
                <span className="shrink-0 rounded-full bg-lux-gold/12 px-2 py-0.5 text-[10.5px] leading-[13px] font-semibold text-lux-gold">
                  {LINK.scope.agency}
                </span>
              ) : null}
            </span>
            <span className="truncate font-mono text-xs text-lux-text-dim">
              {toDisplayUrl(link.url)}
            </span>
          </li>
        ))}
        {hidden > 0 ? (
          <li className="text-lux-text-dim">
            + {hidden} {LINK.dialog.others}
          </li>
        ) : null}
      </ul>
    </ConfirmModalContent>
  )
}
