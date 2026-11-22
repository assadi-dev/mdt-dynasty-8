"use client"

import { ExternalLinkIcon, ShieldAlertIcon, ShieldOffIcon } from "lucide-react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { buttonVariants } from "@/components/ui/button"
import { LINK } from "@/constants/link"
import { cn } from "@/lib/utils"

import { toHost } from "../../../services/links.utils"

// La page du site : une `iframe` sur toute la place restante. Le fond blanc est celui d'un
// navigateur : beaucoup de sites n'en posent pas.
// `sandbox` : les scripts, les formulaires, les fenêtres que la page ouvre et les téléchargements
// restent permis ; jamais de navigation de la fenêtre de l'app (`allow-top-navigation`).
// `referrerPolicy` : l'adresse du back-office n'est pas transmise au site.
export function BrowserFrame({
  url,
  reloadKey,
  onLoad,
}: {
  url: string
  // Change à chaque « Recharger » : l'`iframe` se rouvre sur l'adresse du lien.
  reloadKey: number
  onLoad: () => void
}) {
  return (
    <iframe
      key={reloadKey}
      src={url}
      title={LINK.browser.frameTitle}
      onLoad={onLoad}
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
      referrerPolicy="no-referrer"
      className="size-full min-h-0 flex-1 border-0 bg-white"
    />
  )
}

// La vérification de la page est en cours : un `status` du serveur dit si le site accepte l'affichage.
export function BrowserChecking() {
  return (
    <div
      role="status"
      className="flex flex-1 items-center justify-center gap-2.5 text-[13px] text-muted-foreground"
    >
      <LoaderSpinner />
      {LINK.browser.checking}
    </div>
  )
}

// La page ne s'affiche pas dans le navigateur intégré : le site la refuse (`refused`) ou l'adresse
// commence par `http://` (`insecure`). Un message et le moyen de l'ouvrir dans un onglet du navigateur
// (un lien, qui a l'aspect d'un bouton). Seul bouton or de la page.
export function BrowserBlocked({
  reason,
  url,
}: {
  reason: "refused" | "insecure"
  url: string
}) {
  const { browser } = LINK
  const text = browser[reason]
  const Icon = reason === "insecure" ? ShieldAlertIcon : ShieldOffIcon

  return (
    <div className="flex flex-1 items-center justify-center px-6 py-10">
      <div className="flex max-w-[420px] flex-col items-center gap-3.5 text-center">
        <span
          aria-hidden="true"
          className={cn(
            "grid size-[52px] place-items-center rounded-[14px]",
            reason === "insecure"
              ? "bg-destructive/16 text-danger-text"
              : "bg-primary/16 text-gold"
          )}
        >
          <Icon className="size-[22px]" />
        </span>
        <h2 className="text-[17px] font-bold text-foreground">{text.title}</h2>
        <p className="text-[12.5px] leading-relaxed text-muted-foreground">
          {text.description.replace("{host}", toHost(url))}
        </p>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({
            className:
              "h-[38px] gap-2 rounded-[10px] px-4 text-[12.5px] font-bold",
          })}
        >
          <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
          {browser.openInNewTab}
        </a>
      </div>
    </div>
  )
}
