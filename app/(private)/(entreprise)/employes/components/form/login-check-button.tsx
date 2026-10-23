"use client"

import { CheckIcon, SearchCheckIcon, XIcon } from "lucide-react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { EMPLOYEE } from "@/constants/employee"
import { cn } from "@/lib/utils"

// Les quatre états du bouton, ceux du `useMutation` de la vérification (`use-check-employee-login`).
export type LoginCheckStatus = "idle" | "pending" | "success" | "error"

const { checkLogin } = EMPLOYEE.form

const ICON = "size-3.5 shrink-0"

// Chaque état a son texte, son icône et sa couleur : repos en verre clair, attente (le spinner de
// l'app), succès en vert, danger en corail (`lux-alert`, le rouge du thème, comme les erreurs du
// formulaire).
const STATES = {
  idle: {
    label: checkLogin.idle,
    icon: <SearchCheckIcon aria-hidden="true" className={ICON} />,
    className:
      "border-lux-cream/12 bg-lux-cream/8 text-lux-cream hover:bg-lux-cream/16",
  },
  pending: {
    label: checkLogin.pending,
    icon: <LoaderSpinner aria-hidden="true" className={ICON} />,
    className: "border-lux-gold/30 bg-lux-gold/12 text-lux-gold",
  },
  success: {
    label: checkLogin.success,
    icon: <CheckIcon aria-hidden="true" className={ICON} />,
    className: "border-emerald-400/30 bg-emerald-400/16 text-emerald-300",
  },
  error: {
    label: checkLogin.error,
    icon: <XIcon aria-hidden="true" className={ICON} />,
    className: "border-lux-alert/40 bg-lux-alert/16 text-lux-alert-soft",
  },
} satisfies Record<
  LoginCheckStatus,
  { label: string; icon: React.ReactNode; className: string }
>

// Le bouton « Vérifier » de l'identifiant, posé sur la ligne du libellé « Email », collé à droite et
// centré (`labelAddon` d'`InputField`) : un clic demande au serveur si l'identifiant est libre. Repos →
// spinner → « Disponible » (vert) ou « Indisponible » (corail ; la raison, identifiant déjà pris ou
// invalide, est écrite sous le champ). Cliquer après un résultat revérifie. Le formulaire le remet au
// repos dès que l'identifiant change. « Vérifier la validité de l'email » s'affiche en info-bulle au
// survol et au focus clavier. Largeur fixe : le bouton ne se redimensionne pas d'un état à l'autre.
// Pendant l'attente (ou si le formulaire part) le bouton est inactif : `aria-disabled` et un clic qui ne
// fait rien, pas `disabled`. Le `disabled` de `TooltipTrigger` ne désactive que l'info-bulle, pas le
// bouton : un second clic relancerait la requête (même motif que `GtaMapButton`).
export function LoginCheckButton({
  status,
  onCheck,
  disabled = false,
}: {
  status: LoginCheckStatus
  onCheck: () => void
  disabled?: boolean
}) {
  const { label, icon, className } = STATES[status]
  const inactive = disabled || status === "pending"

  return (
    <>
      <Tooltip>
        <TooltipTrigger
          type="button"
          onClick={() => {
            if (!inactive) onCheck()
          }}
          aria-disabled={inactive || undefined}
          aria-busy={status === "pending"}
          data-status={status}
          className={cn(
            "inline-flex h-6 w-[104px] shrink-0 items-center justify-center gap-1.5 rounded-md border px-2 text-[12px] font-medium transition-colors duration-200 outline-none focus-visible:shadow-lux-focus aria-disabled:cursor-default motion-reduce:transition-none",
            // Bloqué par le formulaire (envoi en cours) : atténué. En attente, le spinner doit rester net.
            disabled && status !== "pending" && "opacity-60",
            className
          )}
        >
          {/* Re-monté à chaque état : l'icône entre en fondu et en léger zoom. */}
          <span
            key={status}
            className="flex animate-in duration-200 zoom-in-90 fade-in motion-reduce:animate-none"
          >
            {icon}
          </span>
          <span>{label}</span>
        </TooltipTrigger>
        <TooltipContent side="top" align="end">
          {checkLogin.tooltip}
        </TooltipContent>
      </Tooltip>
      {/* Le résultat, annoncé : le bouton change de texte, ce qu'un lecteur d'écran ne lit pas toujours. */}
      <span role="status" className="sr-only">
        {status === "success" ? checkLogin.successMessage : ""}
      </span>
    </>
  )
}
