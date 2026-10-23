"use client"

import { BriefcaseIcon, CopyIcon, CrownIcon, PhoneIcon } from "lucide-react"
import { motion } from "motion/react"

import { TEAM_MEMBER } from "@/constants/team-member"
import { DEFAULT_ROLES } from "@/core/roles"
import type { TeamMember } from "@/features/employees/dto/schema"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import { EASE_OUT } from "@/lib/animation"
import { toFullName } from "@/lib/full-name"
import { cn } from "@/lib/utils"

import { MemberPortrait } from "./member-portrait"

// Les premières cartes entrent l'une après l'autre ; au-delà, toutes ensemble.
const STAGGERED_CARDS = 10
const CARD_STAGGER = 0.04

const COPY_MESSAGES = {
  success: TEAM_MEMBER.success.copyPhone,
  error: TEAM_MEMBER.error.copyPhone,
}

// Le survol de la carte (ou le focus dedans) se fait en fondu : la même durée et la même courbe pour
// la carte, la pastille et le bouton, pour qu'ils arrivent ensemble. Sans mouvement (`motion-reduce`),
// l'état change d'un coup.
//
// La pastille du numéro : au repos, un verre clair ; au survol, elle devient le bouton or de la
// maquette. Le texte ne change pas (le numéro seul), seuls le fond, la couleur et la graisse bougent.
const PHONE_CHIP =
  "flex h-[30px] min-w-0 flex-1 items-center gap-1.5 rounded-full border border-lux-cream/12 bg-lux-cream/8 px-2.5 text-[12.5px] font-medium tracking-[0.3px] text-lux-cream transition-[color,background-color,border-color,font-weight] duration-250 ease-out motion-reduce:transition-none group-focus-within:border-transparent group-focus-within:bg-lux-gold group-focus-within:font-semibold group-focus-within:text-lux-ink group-hover:border-transparent group-hover:bg-lux-gold group-hover:font-semibold group-hover:text-lux-ink"

// Le bouton rond « copier » : il ne prend aucune place au repos (largeur nulle, mais il reste
// atteignable au clavier : le focus l'ouvre). Au survol de la carte, il apparaît : la largeur s'ouvre
// (la pastille lui cède la place), il se fond, glisse depuis la droite et grandit de 75 % à 100 %.
// Il reste visible sur un écran tactile, qui n'a pas de survol.
const COPY_BUTTON =
  "grid h-[30px] w-0 shrink-0 translate-x-2 scale-75 place-items-center overflow-hidden rounded-full border-0 bg-lux-cream/8 text-lux-cream opacity-0 outline-none transition-[width,margin,opacity,translate,scale,background-color] duration-250 ease-out motion-reduce:transition-none group-focus-within:ml-1.5 group-focus-within:w-[30px] group-focus-within:translate-x-0 group-focus-within:scale-100 group-focus-within:border group-focus-within:border-lux-cream/12 group-focus-within:opacity-100 group-hover:ml-1.5 group-hover:w-[30px] group-hover:translate-x-0 group-hover:scale-100 group-hover:border group-hover:border-lux-cream/12 group-hover:opacity-100 hover:bg-lux-cream/16 focus-visible:shadow-lux-focus pointer-coarse:ml-1.5 pointer-coarse:w-[30px] pointer-coarse:translate-x-0 pointer-coarse:scale-100 pointer-coarse:border pointer-coarse:border-lux-cream/12 pointer-coarse:opacity-100"

// Le grade en pastille de verre, en haut à gauche. Les rôles d'en haut (Admin, Patron : rang 0 ou 1)
// sont dorés pleins, avec une couronne (même règle que la liste des employés) ; les autres portent
// une mallette.
function RoleChip({ role }: { role: TeamMember["role"] }) {
  const isTop = role !== null && role.level <= DEFAULT_ROLES.patron.level
  const Icon = isTop ? CrownIcon : BriefcaseIcon
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-[5px] rounded-full border px-[9px] py-1 text-[11px] leading-none",
        isTop
          ? "border-transparent bg-lux-gold font-bold text-lux-ink"
          : "border-lux-cream/16 bg-lux-ink/65 font-semibold text-lux-cream backdrop-blur-lux-sm"
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn("size-[11px] shrink-0", !isTop && "text-lux-gold")}
      />
      <span className="truncate">{role?.name ?? TEAM_MEMBER.card.noRole}</span>
    </span>
  )
}

// Le numéro, et le bouton qui le copie. Les numéros sont ceux du jeu : on les copie pour les composer
// en jeu, il n'y a pas de lien `tel:`. Sans numéro, une pastille éteinte.
function PhoneRow({ member }: { member: TeamMember }) {
  const copy = useCopyToClipboard()

  if (!member.phone) {
    return (
      <div className="flex h-[30px] items-center gap-1.5 rounded-full border border-lux-cream/12 bg-lux-cream/8 px-2.5 text-[12.5px] text-lux-muted">
        <PhoneIcon aria-hidden="true" className="size-3 shrink-0" />
        <span className="truncate">{TEAM_MEMBER.card.noPhone}</span>
      </div>
    )
  }

  return (
    <div className="flex items-center">
      <span className={PHONE_CHIP}>
        <PhoneIcon
          aria-hidden="true"
          className="size-3 shrink-0 text-lux-gold transition-colors duration-250 ease-out group-focus-within:text-lux-ink group-hover:text-lux-ink motion-reduce:transition-none"
        />
        <span className="truncate">{member.phone}</span>
      </span>
      <button
        type="button"
        aria-label={`${TEAM_MEMBER.card.copyPhone} ${toFullName(member)}`}
        onClick={() => copy(member.phone, COPY_MESSAGES)}
        className={COPY_BUTTON}
      >
        <CopyIcon aria-hidden="true" className="size-[13px]" />
      </button>
    </div>
  )
}

// La carte portrait de la maquette « BO Trombinoscope V4 » (213 × 300) : la photo (ou le monogramme)
// remplit la carte, le grade est en haut à gauche, « Prénom Nom » et le numéro en bas. Elle ne mène
// nulle part : le trombinoscope ne fait que présenter l'équipe (les fiches se gèrent dans Employés).
export function MemberCard({
  member,
  index,
}: {
  member: TeamMember
  // Rang dans la page, pour l'ordre d'entrée.
  index: number
}) {
  const fullName = toFullName(member)
  return (
    <motion.li
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        ease: EASE_OUT,
        delay: Math.min(index, STAGGERED_CARDS) * CARD_STAGGER,
      }}
    >
      <article className="group relative flex h-[300px] flex-col justify-between overflow-hidden rounded-[18px] border border-lux-cream/12 bg-lux-surface-1 p-3 transition-[border-color,box-shadow] duration-250 ease-out focus-within:border-lux-gold focus-within:shadow-lux-gold hover:border-lux-gold hover:shadow-lux-gold motion-reduce:transition-none">
        <MemberPortrait member={member} />
        <div className="relative flex">
          <RoleChip role={member.role} />
        </div>
        <div className="relative flex flex-col gap-2">
          <span
            title={fullName}
            className="truncate text-base font-semibold text-lux-cream"
          >
            {fullName}
          </span>
          <PhoneRow member={member} />
        </div>
      </article>
    </motion.li>
  )
}
