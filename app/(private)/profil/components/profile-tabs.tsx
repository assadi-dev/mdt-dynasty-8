"use client"

import {
  ActivityIcon,
  BotIcon,
  SlidersHorizontalIcon,
  ShieldCheckIcon,
  UserRoundIcon,
} from "lucide-react"

import { Reveal } from "@/components/shared/Motion/reveal"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { EmployeeProfile } from "@/features/employees/dto/schema"

import { useProfileTab } from "../hooks/use-profile-tab"
import { DEFAULT_PROFILE_TAB, type ProfileTab } from "../types/profile"
import { ActivitiesPanel } from "./activities/activities-panel"
import { ChangeEmailForm } from "./form/change-email-form"
import { ChangePasswordForm } from "./form/change-password-form"
import { PersonalInfoForm } from "./form/personal-info-form"
import { McpPanel } from "./mcp/mcp-panel"
import { PreferencesPanel } from "./preferences/preferences-panel"

// Les panneaux attendent un instant : la barre d'onglets et la carte du profil entrent d'abord.
const PANEL_DELAY = 0.1

const TRIGGER_CLASS_NAME =
  "h-9 flex-none gap-2 rounded-lg px-3.5 text-subtle hover:text-foreground data-active:bg-tint/16 data-active:text-gold-soft dark:text-subtle dark:hover:text-foreground dark:data-active:border-transparent dark:data-active:bg-tint/16 dark:data-active:text-gold-soft"

export function ProfileTabs({
  userId,
  currentEmail,
  profile,
  profileUpdatedLabel,
  passwordAgeLabel,
  isAdmin,
  canReadActivities = true,
  canReadMcp,
  canWriteMcp = false,
  mcpUrl,
}: {
  userId: string
  currentEmail: string
  profile: EmployeeProfile
  profileUpdatedLabel: string
  passwordAgeLabel: string
  // Compte du rôle système (Admin) : le panneau Préférences lui rappelle la règle du dernier
  // Admin.
  isAdmin: boolean
  // `audit-log:read` : voir sa propre trace. Sans lui, l'onglet « Mes activités » n'existe pas (un lien `?view=activites` ouvre l'onglet
  // par défaut), plutôt qu'un panneau qui ne charge qu'une erreur.
  canReadActivities?: boolean
  // `mcp:read` : sans lui, l'onglet « MCP » n'existe pas, selon la même règle que « Mes activités ».
  canReadMcp: boolean
  // `mcp:write` et `transaction:update` : la carte du jeton annonce que l'assistant pourra changer des statuts.
  canWriteMcp?: boolean
  // L'adresse du serveur MCP (`McpServicesImpl.endpointUrl`, lue côté serveur par la page) : l'onglet MCP l'affiche, à copier.
  mcpUrl: string
}) {
  const [requestedTab, setTab] = useProfileTab()
  const isHidden =
    (requestedTab === "activites" && !canReadActivities) ||
    (requestedTab === "mcp" && !canReadMcp)
  const tab = isHidden ? DEFAULT_PROFILE_TAB : requestedTab

  // Chaque panneau rejoue sa cascade quand on l'ouvre (`show`), sans être démonté : la
  // saisie en cours de `keepMounted` survit au changement d'onglet.
  return (
    <Tabs
      value={tab}
      onValueChange={(value) => setTab(value as ProfileTab)}
      className="min-w-0 gap-5"
    >
      <Reveal from={{ y: -8 }} delay={0.05}>
        {/* Sur un écran étroit, la barre défile à l'horizontale, sans ascenseur visible. `overflow-y-hidden` est explicite :
            `overflow-x-auto` seul ferait passer l'axe vertical en `auto`, et un ascenseur vertical y apparaîtrait. */}
        <TabsList className="h-auto w-full [scrollbar-width:none] justify-start gap-1 overflow-x-auto overflow-y-hidden rounded-xl border border-foreground/12 bg-card p-1 xl:w-fit [&::-webkit-scrollbar]:hidden">
          <TabsTrigger value="informations" className={TRIGGER_CLASS_NAME}>
            <UserRoundIcon />
            Informations personnelles
          </TabsTrigger>
          <TabsTrigger value="securite" className={TRIGGER_CLASS_NAME}>
            <ShieldCheckIcon />
            Sécurité
          </TabsTrigger>
          {canReadActivities ? (
            <TabsTrigger value="activites" className={TRIGGER_CLASS_NAME}>
              <ActivityIcon />
              Mes activités
            </TabsTrigger>
          ) : null}
          <TabsTrigger value="preferences" className={TRIGGER_CLASS_NAME}>
            <SlidersHorizontalIcon />
            Préférences
          </TabsTrigger>
          {canReadMcp ? (
            <TabsTrigger value="mcp" className={TRIGGER_CLASS_NAME}>
              <BotIcon />
              MCP
            </TabsTrigger>
          ) : null}
        </TabsList>
      </Reveal>

      {/* `keepMounted` : changer d'onglet ne perd pas ce qui est en cours de saisie. */}
      <TabsContent value="informations" keepMounted>
        <Reveal show={tab === "informations"} delay={PANEL_DELAY} bare>
          <PersonalInfoForm
            profile={profile}
            updatedAtLabel={profileUpdatedLabel}
          />
        </Reveal>
      </TabsContent>
      <TabsContent value="securite" keepMounted>
        <Reveal show={tab === "securite"} delay={PANEL_DELAY} bare>
          <div className="grid items-start gap-5 xl:grid-cols-2">
            <ChangeEmailForm currentEmail={currentEmail} />
            <ChangePasswordForm passwordAgeLabel={passwordAgeLabel} />
          </div>
        </Reveal>
      </TabsContent>
      {/* Sans `keepMounted` : le journal n'est chargé qu'à l'ouverture de l'onglet. */}
      {canReadActivities ? (
        <TabsContent value="activites">
          <Reveal show={tab === "activites"} delay={PANEL_DELAY} bare>
            <ActivitiesPanel userId={userId} />
          </Reveal>
        </TabsContent>
      ) : null}
      <TabsContent value="preferences" keepMounted>
        <Reveal show={tab === "preferences"} delay={PANEL_DELAY} bare>
          <PreferencesPanel isAdmin={isAdmin} />
        </Reveal>
      </TabsContent>
      {/* Sans `keepMounted`, comme le journal : le jeton qu'on vient de générer n'est montré qu'une fois, il disparaît dès qu'on quitte l'onglet. */}
      {canReadMcp ? (
        <TabsContent value="mcp">
          <Reveal show={tab === "mcp"} delay={PANEL_DELAY} bare>
            <McpPanel url={mcpUrl} canWrite={canWriteMcp} />
          </Reveal>
        </TabsContent>
      ) : null}
    </Tabs>
  )
}
