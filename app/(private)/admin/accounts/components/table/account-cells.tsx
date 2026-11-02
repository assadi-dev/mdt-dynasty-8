import { CheckIcon, CirclePauseIcon } from "lucide-react"

import { PersonAvatar } from "@/components/shared/Avatars/person-avatar"
import { ACCOUNT } from "@/constants/account"
import type { Account } from "@/features/accounts/dto/schema"
import { toFullName, toInitials } from "@/lib/full-name"

// Avatar (la photo de la fiche quand il y en a une, le monogramme sinon : `PersonAvatar`), « Prénom Nom » et
// l'identifiant de connexion en dessous. Le compte connecté
// porte la pastille « Vous ».
export function AccountIdentityCell({
  account,
  isSelf,
}: {
  account: Account
  isSelf: boolean
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <PersonAvatar src={account.photoUrl} initials={toInitials(account)} />
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate text-[13px] font-semibold text-lux-cream">
            {toFullName(account)}
          </span>
          {isSelf ? (
            <span className="shrink-0 rounded-full border border-lux-gold/40 px-1.5 py-px text-[10px] font-semibold tracking-wide text-lux-gold uppercase">
              {ACCOUNT.self}
            </span>
          ) : null}
        </span>
        <span className="truncate text-[11.5px] text-lux-text-soft">
          {account.email}
        </span>
      </div>
    </div>
  )
}

const PILL =
  "inline-flex items-center gap-1 rounded-full border px-2 py-[3px] text-[11px] leading-none font-semibold"

// « Actif » (coche verte) ou « Suspendu » (rouge doux), comme l'état du compte de la page Employés.
export function AccountStatusBadge({ suspended }: { suspended: boolean }) {
  return suspended ? (
    <span className={`${PILL} border-lux-alert-soft/40 text-lux-alert-soft`}>
      <CirclePauseIcon aria-hidden="true" className="size-3" />
      {ACCOUNT.status.suspended}
    </span>
  ) : (
    <span className={`${PILL} border-lux-cream/12 text-lux-text-soft`}>
      <CheckIcon aria-hidden="true" className="size-3 text-emerald-400" />
      {ACCOUNT.status.active}
    </span>
  )
}
