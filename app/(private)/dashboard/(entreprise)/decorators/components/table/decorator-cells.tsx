"use client"

import { MailIcon } from "lucide-react"
import { useState } from "react"

import { DECORATOR } from "@/constants/decorator"
import type { Decorator } from "@/features/decorators/dto/schema"
import { toFullName, toInitials } from "@/lib/full-name"

import { decoratorTriggerId } from "../../hooks/use-decorator-panel"

// L'avatar : la photo, ou les initiales si elle manque ou ne se charge pas.
function DecoratorAvatar({ decorator }: { decorator: Decorator }) {
  const [failedUrl, setFailedUrl] = useState<string>()
  const photoUrl =
    decorator.photoUrl && decorator.photoUrl !== failedUrl
      ? decorator.photoUrl
      : null

  return (
    <span
      aria-hidden="true"
      className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-lux-gold/16 text-[12.5px] font-semibold text-lux-gold group-data-[active=true]/row:ring-1 group-data-[active=true]/row:ring-lux-gold/40"
    >
      {photoUrl ? (
        // Image servie par `/api/v1/media` : `next/image` n'a rien à optimiser ici.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={photoUrl}
          src={photoUrl}
          alt=""
          draggable={false}
          onError={() => setFailedUrl(photoUrl)}
          className="size-full object-cover object-[center_20%]"
        />
      ) : (
        toInitials(decorator)
      )}
    </span>
  )
}

// Avatar, « Prénom Nom » et, dessous, l'email (ou « Sans email » en italique). Avec `onOpen`, l'ensemble est
// un bouton : il ouvre le panneau de détail ; sans lui (vue mobile, où le panneau est désactivé), c'est du
// texte. Quand c'est le décorateur affiché, la ligne porte `data-active` (`DataTable`, `activeRowId`) et le
// nom passe à l'or, en CSS.
export function DecoratorIdentityCell({
  decorator,
  onOpen,
}: {
  decorator: Decorator
  onOpen?: (decoratorId: string) => void
}) {
  const content = (
    <>
      <DecoratorAvatar decorator={decorator} />
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-[13px] font-semibold text-lux-cream group-data-[active=true]/row:text-lux-gold-soft">
          {toFullName(decorator)}
        </span>
        {decorator.email ? (
          <span className="inline-flex min-w-0 items-center gap-1 text-[11px] text-lux-text-soft">
            <MailIcon
              aria-hidden="true"
              className="size-3 shrink-0 text-lux-muted"
            />
            <span className="truncate">{decorator.email}</span>
          </span>
        ) : (
          <span className="text-[11px] text-lux-muted italic">
            {DECORATOR.noEmail}
          </span>
        )}
      </div>
    </>
  )

  if (!onOpen) {
    return <div className="flex min-w-0 items-center gap-3">{content}</div>
  }
  return (
    <button
      type="button"
      id={decoratorTriggerId(decorator.id)}
      aria-label={`${DECORATOR.detail.open} ${toFullName(decorator)}`}
      onClick={() => onOpen(decorator.id)}
      className="flex min-w-0 cursor-pointer items-center gap-3 rounded-lg text-left outline-none focus-visible:shadow-lux-focus"
    >
      {content}
    </button>
  )
}
