"use client"

import {
  CircleCheckIcon,
  MonitorDownIcon,
  ShareIcon,
  SquarePlusIcon,
} from "lucide-react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { Button } from "@/components/ui/button"
import { INSTALL_APP } from "@/constants/install-app"
import { useInstallApp } from "@/hooks/use-install-app"

import { GOLD_OUTLINE_BUTTON } from "../form/form-styles"
import { SectionCard } from "../section-card"

// Icône de chaque étape de l'installation sur iPhone / iPad (`INSTALL_APP.ios.steps`).
const IOS_STEP_ICONS = [ShareIcon, SquarePlusIcon, CircleCheckIcon] as const

// « Installer le MDT » : ajoute l'app à l'appareil (PWA). Le bouton ouvre la fenêtre d'installation du
// navigateur (`beforeinstallprompt`, capté par `InstallAppProvider`). Là où il n'existe pas, la carte
// l'explique au lieu de rester muette : déjà installée, iPhone / iPad (Safari, sans bouton), autre navigateur.
export function InstallAppCard() {
  const { status, isInstalling, install } = useInstallApp()

  return (
    <SectionCard
      icon={MonitorDownIcon}
      title={INSTALL_APP.title}
      description={INSTALL_APP.description}
    >
      {status === "installed" ? (
        <div role="status" className="flex flex-col gap-1">
          <p className="flex items-center gap-2 text-sm font-medium text-lux-cream">
            <CircleCheckIcon
              aria-hidden="true"
              className="size-4 text-lux-gold"
            />
            {INSTALL_APP.installed.title}
          </p>
          <p className="text-xs text-lux-text-dim">
            {INSTALL_APP.installed.description}
          </p>
        </div>
      ) : status === "ios" ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-lux-text-soft">{INSTALL_APP.ios.intro}</p>
          <ol className="flex flex-col gap-2">
            {INSTALL_APP.ios.steps.map((step, index) => {
              const Icon = IOS_STEP_ICONS[index]
              return (
                <li
                  key={step}
                  className="flex items-center gap-2.5 text-sm text-lux-cream"
                >
                  <Icon
                    aria-hidden="true"
                    className="size-4 shrink-0 text-lux-gold"
                  />
                  {step}
                </li>
              )
            })}
          </ol>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div>
            <Button
              type="button"
              variant="outline"
              onClick={install}
              disabled={status !== "available" || isInstalling}
              className={GOLD_OUTLINE_BUTTON}
            >
              {isInstalling && <LoaderSpinner />}
              {isInstalling
                ? INSTALL_APP.button.pending
                : INSTALL_APP.button.install}
            </Button>
          </div>
          <p className="min-h-4 text-xs text-lux-text-dim">
            {status === "available"
              ? INSTALL_APP.hint.available
              : status === "unavailable"
                ? INSTALL_APP.hint.unavailable
                : null}
          </p>
        </div>
      )}
    </SectionCard>
  )
}
