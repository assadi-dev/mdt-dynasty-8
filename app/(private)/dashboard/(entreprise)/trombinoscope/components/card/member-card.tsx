"use client"

import { CopyIcon, PhoneIcon } from "lucide-react"
import { motion } from "motion/react"

import { TEAM_MEMBER } from "@/constants/team-member"
import type { TeamMember } from "@/features/employees/dto/schema"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import { EASE_OUT } from "@/lib/animation"
import { toFullName } from "@/lib/full-name"

import { MemberPortrait } from "./member-portrait"
import { RoleChip } from "./role-chip"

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
  "flex h-[30px] min-w-0 flex-1 items-center gap-1.5 rounded-full border border-foreground/12 bg-accent/70 px-2.5 text-[12.5px] font-medium tracking-[0.3px] text-foreground transition-[color,background-color,border-color,font-weight] duration-250 ease-out motion-reduce:transition-none group-focus-within:border-transparent group-focus-within:bg-primary group-focus-within:font-semibold group-focus-within:text-primary-foreground group-hover:border-transparent group-hover:bg-primary group-hover:font-semibold group-hover:text-primary-foreground"

// Le bouton rond « copier » : il ne prend aucune place au repos (largeur nulle, mais il reste
// atteignable au clavier : le focus l'ouvre). Au survol de la carte, il apparaît : la largeur s'ouvre
// (la pastille lui cède la place), il se fond, glisse depuis la droite et grandit de 75 % à 100 %.
// Il reste visible sur un écran tactile, qui n'a pas de survol.
const COPY_BUTTON =
  "relative z-20 grid h-[30px] w-0 shrink-0 translate-x-2 scale-75 place-items-center overflow-hidden rounded-full border-0 bg-foreground/8 text-foreground opacity-0 outline-none transition-[width,margin,opacity,translate,scale,background-color] duration-250 ease-out motion-reduce:transition-none group-focus-within:ml-1.5 group-focus-within:w-[30px] group-focus-within:translate-x-0 group-focus-within:scale-100 group-focus-within:border group-focus-within:border-foreground/12 group-focus-within:opacity-100 group-hover:ml-1.5 group-hover:w-[30px] group-hover:translate-x-0 group-hover:scale-100 group-hover:border group-hover:border-foreground/12 group-hover:opacity-100 hover:bg-foreground/16 focus-visible:shadow-lux-focus pointer-coarse:ml-1.5 pointer-coarse:w-[30px] pointer-coarse:translate-x-0 pointer-coarse:scale-100 pointer-coarse:border pointer-coarse:border-foreground/12 pointer-coarse:opacity-100"

// Le numéro, et le bouton qui le copie. Les numéros sont ceux du jeu : on les copie pour les composer
// en jeu, il n'y a pas de lien `tel:`. Sans numéro, une pastille éteinte.
function PhoneRow({ member }: { member: TeamMember }) {
  const copy = useCopyToClipboard()

  if (!member.phone) {
    return (
      <div className="flex h-[30px] items-center gap-1.5 rounded-full border border-foreground/12 bg-foreground/8 px-2.5 text-[12.5px] text-muted-foreground">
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
          className="size-3 shrink-0 text-gold transition-colors duration-250 ease-out group-focus-within:text-primary-foreground group-hover:text-primary-foreground motion-reduce:transition-none"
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
// remplit la carte, le grade est en haut à gauche, « Prénom Nom » et le numéro en bas. Un clic sur la
// carte ouvre la fenêtre de fiche du membre (`onOpen`) : un bouton la couvre en entier, sans rien
// imbriquer dans un autre bouton, et le bouton rond de copie du numéro reste au-dessus. Ce n'est pas un
// lien : la fiche se lit dans une fenêtre, elle ne se gère pas ici (les fiches se gèrent dans Employés).
export function MemberCard({
  member,
  index,
  onOpen,
}: {
  member: TeamMember
  // Rang dans la page, pour l'ordre d'entrée.
  index: number
  onOpen: (member: TeamMember) => void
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
      <article className="dark group relative flex h-[300px] flex-col justify-between overflow-hidden rounded-[18px] border border-foreground/12 bg-card p-3 transition-[border-color,box-shadow] duration-250 ease-out focus-within:border-ring focus-within:shadow-lux-gold hover:border-primary-edge hover:shadow-lux-gold motion-reduce:transition-none">
        <MemberPortrait member={member} />
        <button
          type="button"
          onClick={() => onOpen(member)}
          aria-label={`${TEAM_MEMBER.card.open} ${fullName}`}
          className="absolute inset-0 z-10 cursor-pointer rounded-[18px] outline-none focus-visible:shadow-lux-focus"
        />
        <div className="relative flex">
          <RoleChip role={member.role} />
        </div>
        <div className="relative flex flex-col gap-2">
          <span
            title={fullName}
            className="truncate text-base font-semibold text-foreground"
          >
            {fullName}
          </span>
          <PhoneRow member={member} />
        </div>
      </article>
    </motion.li>
  )
}
