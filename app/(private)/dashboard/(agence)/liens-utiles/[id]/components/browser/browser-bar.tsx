"use client"

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ExternalLinkIcon,
  RotateCwIcon,
  type LucideIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { LINK } from "@/constants/link"

function BarButton({
  icon: Icon,
  label,
  onClick,
  disabled,
}: {
  icon: LucideIcon
  label: string
  onClick: () => void
  disabled: boolean
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="size-8 shrink-0 rounded-lg text-foreground hover:bg-foreground/8 disabled:text-muted-foreground/60 dark:hover:bg-foreground/8"
    >
      <Icon aria-hidden="true" className="size-[15px]" />
    </Button>
  )
}

// La barre du navigateur intégré : Précédent, Suivant, Recharger. Elle n'a pas de barre d'adresse, et
// « Nouvel onglet » (avec son infobulle) est **caché** (`hidden`) sans être retiré : cf.
// `decisions/liens-utiles.md`. Précédent, Suivant et Recharger sont désactivés quand aucune page n'est
// affichée (vérification en cours, site refusé, adresse non sécurisée) ; Précédent l'est aussi tant que
// le site n'a rien ajouté à l'historique, Suivant tant qu'il n'y a pas de page « devant ».
export function BrowserBar({
  url,
  isPageShown,
  canGoBack,
  canGoForward,
  onBack,
  onForward,
  onReload,
}: {
  url: string
  isPageShown: boolean
  // Le site a ajouté une page à l'historique (cf. `useLinkBrowser`) : sans cela, il n'y a rien à remonter.
  canGoBack: boolean
  canGoForward: boolean
  onBack: () => void
  onForward: () => void
  onReload: () => void
}) {
  const { browser } = LINK

  return (
    <div className="flex items-center gap-1.5 border-b border-foreground/12 px-2.5 py-2">
      <BarButton
        icon={ArrowLeftIcon}
        label={browser.back}
        onClick={onBack}
        disabled={!isPageShown || !canGoBack}
      />
      <BarButton
        icon={ArrowRightIcon}
        label={browser.forward}
        onClick={onForward}
        disabled={!isPageShown || !canGoForward}
      />
      <BarButton
        icon={RotateCwIcon}
        label={browser.reload}
        onClick={onReload}
        disabled={!isPageShown}
      />

      <Tooltip>
        <TooltipTrigger
          render={
            <a
              hidden
              href={url}
              aria-label={browser.newTab}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-foreground/12 px-2.5 text-xs font-semibold text-foreground outline-none hover:bg-foreground/8 focus-visible:shadow-lux-focus"
            />
          }
        >
          <ExternalLinkIcon
            aria-hidden="true"
            className="size-[13px] text-muted-foreground"
          />
          <span className="hidden sm:inline">{browser.newTab}</span>
        </TooltipTrigger>
        <TooltipContent side="bottom" align="end" className="">
          {browser.newTabTip}
        </TooltipContent>
      </Tooltip>
    </div>
  )
}
