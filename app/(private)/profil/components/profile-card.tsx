import { ClockIcon, IdCardIcon, MailIcon, PhoneIcon } from "lucide-react"
import type { LucideIcon } from "lucide-react"

import { SignOutButton } from "@/components/shared/Auth/sign-out-button"
import { showUserInitials } from "@/lib/user-session"

import type { ProfileTile, ProfileTileKey } from "../types/profile"

const TILE_ICONS: Record<ProfileTileKey, LucideIcon> = {
  email: MailIcon,
  phone: PhoneIcon,
  matricule: IdCardIcon,
  lastSignIn: ClockIcon,
}

// Colonne de gauche, identique sur les trois onglets : identité du compte et coordonnées.
// Rendue côté serveur : les dates sont formatées par l'appelant (`profile-view.ts`).
// Sur grand écran la carte reste collée pendant qu'on défile les onglets (le parent de la
// page est en `items-start`, sinon la cellule de la grille s'étire et `sticky` n'a aucun
// effet). `top-24` laisse passer la topbar collante (≈ 70 px une fois compacte). Si
// l'écran est trop bas pour toute la carte, elle défile en interne : « Se déconnecter »
// reste atteignable.
export function ProfileCard({
  name,
  roleName,
  memberSinceLabel,
  tiles,
}: {
  name: string
  roleName: string | null
  memberSinceLabel: string
  tiles: ProfileTile[]
}) {
  return (
    <section
      aria-label="Mon profil"
      className="overflow-hidden rounded-2xl border border-lux-cream/12 bg-lux-surface-1 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:overscroll-contain"
    >
      <div
        aria-hidden="true"
        className="h-24 bg-linear-to-br from-lux-gold/40 via-lux-gold/16 to-lux-surface-3"
      />
      <div className="-mt-10 flex flex-col items-center gap-1.5 px-5 pb-5 text-center">
        <span
          aria-hidden="true"
          className="grid size-20 place-items-center rounded-full border-4 border-lux-surface-1 bg-lux-gold text-2xl font-semibold text-lux-ink"
        >
          {showUserInitials(name)}
        </span>
        <h2 className="text-lg font-bold text-lux-cream">{name}</h2>
        <span className="rounded-full border border-lux-gold/30 bg-lux-gold/12 px-3 py-0.5 text-xs font-medium text-lux-gold-soft">
          {roleName ?? "Sans rôle"}
        </span>
        <p className="text-xs text-lux-text-dim">
          Membre depuis le {memberSinceLabel}
        </p>
      </div>

      <dl className="flex flex-col gap-2 px-4 pb-4">
        {tiles.map(({ key, label, value }) => {
          const Icon = TILE_ICONS[key]
          return (
            <div
              key={key}
              className="flex items-center gap-3 rounded-xl border border-lux-cream/8 bg-lux-ink p-3"
            >
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-lg bg-lux-gold/12 text-lux-gold"
              >
                <Icon className="size-4" />
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <dt className="text-[11px] text-lux-text-dim">{label}</dt>
                <dd className="truncate text-sm text-lux-cream" title={value}>
                  {value}
                </dd>
              </div>
            </div>
          )
        })}
      </dl>

      <div className="border-t border-lux-cream/12 p-4">
        <SignOutButton className="h-10 w-full rounded-md" />
      </div>
    </section>
  )
}
