"use client"

import { CheckIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { CONSENT } from "@/constants/consent"

import { useConsent } from "../hooks/use-consent"

type AutorisationPageClientProps = {
  // Les accès demandés, séparés par des espaces (le paramètre `scope` de l'adresse).
  scope: string | undefined
  // `mcp:read` : sans elle, aucun accès à accorder, seulement le retour à l'application (qui reçoit un refus).
  canAllow: boolean
  // `mcp:write` et `transaction:update` : l'application pourra aussi changer le statut des locations et ventes.
  canWrite: boolean
}

export function AutorisationPageClient({
  scope,
  canAllow,
  canWrite,
}: AutorisationPageClientProps) {
  const consent = useConsent()

  if (!canAllow) {
    return (
      <div className="flex flex-col gap-6">
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-danger-text"
        >
          {CONSENT.forbidden}
        </p>
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={consent.isPending}
            onClick={() => consent.mutate({ accept: false, scope })}
          >
            {consent.isPending && <LoaderSpinner />}
            {CONSENT.button.back}
          </Button>
        </div>
      </div>
    )
  }

  const scopes = (scope ?? "").split(" ").filter(Boolean)
  const items = [
    ...scopes.map((name) => CONSENT.scopes[name] ?? name),
    CONSENT.data.read,
    canWrite ? CONSENT.data.write : CONSENT.data.readOnly,
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <p className="text-sm text-fg-2">{CONSENT.intro}</p>
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2 text-sm text-foreground"
            >
              <CheckIcon
                aria-hidden
                className="mt-0.5 size-4 shrink-0 text-success"
              />
              {item}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          disabled={consent.isPending}
          onClick={() => consent.mutate({ accept: false, scope })}
        >
          {CONSENT.button.deny}
        </Button>
        <Button
          type="button"
          disabled={consent.isPending}
          onClick={() => consent.mutate({ accept: true, scope })}
        >
          {consent.isPending && <LoaderSpinner />}
          {CONSENT.button.allow}
        </Button>
      </div>
    </div>
  )
}
