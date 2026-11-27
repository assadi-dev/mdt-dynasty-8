"use client"

import { CopyIcon, EyeOffIcon, KeyRoundIcon, TerminalIcon } from "lucide-react"
import { useState } from "react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { MCP_TOKEN, mcpAddCommand } from "@/constants/mcp-token"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import {
  MCP_TOKEN_NEVER_HOURS,
  type McpTokenHours,
} from "@/features/mcp/dto/schema"
import { formatLongDateTime } from "@/lib/date-format"

import { useMcpTokenMutation } from "../../hooks/use-mcp-token-mutation"
import { GOLD_OUTLINE_BUTTON } from "../form/form-styles"
import { SectionCard } from "../section-card"

// Une valeur à lire et à copier : le texte à gauche (coupé s'il est trop long), le bouton de copie à droite. `label` ne sert qu'aux
// lecteurs d'écran, quand rien de visible ne nomme la valeur.
function CopyField({
  value,
  label,
  copyLabel,
  onCopy,
}: {
  value: string
  label?: string
  copyLabel: string
  onCopy: () => void
}) {
  return (
    <div className="flex items-center gap-2 rounded-md border border-tint/25 bg-tint/8 py-2 pr-2 pl-3.5">
      {label ? <span className="sr-only">{label}</span> : null}
      <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-foreground">
        {value}
      </code>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={copyLabel}
        onClick={onCopy}
      >
        <CopyIcon />
      </Button>
    </div>
  )
}

// Génère un jeton d'accès MCP au nom de l'employé connecté (`POST /api/v1/mcp-token`). Le jeton est **montré une seule fois** : il
// vit dans l'état de la mutation, jamais ailleurs, et « Masquer » l'efface. Rien n'est enregistré dans le navigateur. `url` est l'adresse
// du serveur MCP (`McpServicesImpl.endpointUrl`, lue côté serveur par la page) : visible avant toute génération, à copier.
export function McpTokenCard({
  url,
  canWrite = false,
}: {
  url: string
  // L'assistant pourra changer des statuts (`mcp:write` et `transaction:update`) : seule la description change.
  canWrite?: boolean
}) {
  const { create } = useMcpTokenMutation()
  const copy = useCopyToClipboard()
  const [hours, setHours] = useState<string>(MCP_TOKEN.duration.default)
  const generated = create.data
  const isNever = hours === MCP_TOKEN.duration.never
  // La durée de **ce** jeton (celle demandée), pas celle que la liste affiche maintenant : on peut la changer après la génération.
  const generatedNever = create.variables?.hours === MCP_TOKEN_NEVER_HOURS

  return (
    <SectionCard
      icon={KeyRoundIcon}
      title={MCP_TOKEN.title}
      description={MCP_TOKEN.description[canWrite ? "write" : "read"]}
    >
      <div className="flex flex-col gap-2">
        <span id="mcp-endpoint-label" className="text-sm font-medium text-fg-2">
          {MCP_TOKEN.endpoint.label}
        </span>
        <div role="group" aria-labelledby="mcp-endpoint-label">
          <CopyField
            value={url}
            copyLabel={MCP_TOKEN.copy.url}
            onCopy={() =>
              copy(url, {
                success: MCP_TOKEN.copy.urlCopied,
                error: MCP_TOKEN.copy.failed,
              })
            }
          />
        </div>
        <p className="text-xs text-meta">{MCP_TOKEN.endpoint.hint}</p>
      </div>

      <div className="flex flex-col gap-2">
        <span
          id="mcp-token-hours-label"
          className="text-sm font-medium text-fg-2"
        >
          {MCP_TOKEN.duration.label}
        </span>
        <Select
          items={MCP_TOKEN.duration.options}
          value={hours}
          onValueChange={(value) => value && setHours(value)}
          disabled={create.isPending}
        >
          <SelectTrigger
            aria-labelledby="mcp-token-hours-label"
            className="h-11 w-full rounded-md border-foreground/12 bg-card px-3.5 text-foreground hover:bg-surface-warm dark:bg-card dark:hover:bg-surface-warm"
          >
            <SelectValue placeholder="" />
          </SelectTrigger>
          <SelectContent
            alignItemWithTrigger={false}
            align="start"
            className="ring-foreground/12"
          >
            {MCP_TOKEN.duration.options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p
          className={isNever ? "text-xs text-danger-text" : "text-xs text-meta"}
        >
          {isNever ? MCP_TOKEN.duration.hintNever : MCP_TOKEN.duration.hint}
        </p>
      </div>

      <div>
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            create.mutate({ hours: Number(hours) as McpTokenHours })
          }
          disabled={create.isPending}
          className={GOLD_OUTLINE_BUTTON}
        >
          {create.isPending && <LoaderSpinner />}
          {create.isPending
            ? MCP_TOKEN.button.generating
            : MCP_TOKEN.button.generate}
        </Button>
      </div>

      {generated ? (
        <div
          role="status"
          aria-label={MCP_TOKEN.result.title}
          className="flex flex-col gap-3 border-t border-foreground/12 pt-5"
        >
          <CopyField
            value={generated.token}
            label={MCP_TOKEN.result.token}
            copyLabel={MCP_TOKEN.copy.token}
            onCopy={() =>
              copy(generated.token, {
                success: MCP_TOKEN.copy.tokenCopied,
                error: MCP_TOKEN.copy.failed,
              })
            }
          />
          <p className="text-sm text-fg-2">
            {(generatedNever
              ? MCP_TOKEN.result.neverExpires
              : MCP_TOKEN.result.validUntil)(
              formatLongDateTime(generated.expiresAt)
            )}
          </p>
          <p className="text-xs text-meta">{MCP_TOKEN.result.warning}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                copy(mcpAddCommand(generated.url, generated.token), {
                  success: MCP_TOKEN.copy.commandCopied,
                  error: MCP_TOKEN.copy.failed,
                })
              }
              className={GOLD_OUTLINE_BUTTON}
            >
              <TerminalIcon />
              {MCP_TOKEN.copy.command}
            </Button>
            <Button type="button" variant="ghost" onClick={create.reset}>
              <EyeOffIcon />
              {MCP_TOKEN.button.hide}
            </Button>
          </div>
        </div>
      ) : null}
    </SectionCard>
  )
}
