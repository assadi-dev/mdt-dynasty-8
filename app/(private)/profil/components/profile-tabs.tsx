"use client"

import { ActivityIcon, ShieldCheckIcon, UserRoundIcon } from "lucide-react"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { EmployeeProfile } from "@/features/employees/dto/schema"

import { useProfileTab } from "../hooks/use-profile-tab"
import type { ProfileTab } from "../types/profile"
import { ActivitiesPanel } from "./activities/activities-panel"
import { ChangeEmailForm } from "./form/change-email-form"
import { ChangePasswordForm } from "./form/change-password-form"
import { PersonalInfoForm } from "./form/personal-info-form"

const TRIGGER_CLASS_NAME =
  "h-9 flex-none gap-2 rounded-lg px-3.5 text-lux-text-nav hover:text-lux-cream data-active:bg-lux-gold/16 data-active:text-lux-gold-soft dark:text-lux-text-nav dark:hover:text-lux-cream dark:data-active:border-transparent dark:data-active:bg-lux-gold/16 dark:data-active:text-lux-gold-soft"

export function ProfileTabs({
  userId,
  currentEmail,
  profile,
  profileUpdatedLabel,
  passwordAgeLabel,
}: {
  userId: string
  currentEmail: string
  profile: EmployeeProfile
  profileUpdatedLabel: string
  passwordAgeLabel: string
}) {
  const [tab, setTab] = useProfileTab()

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => setTab(value as ProfileTab)}
      className="min-w-0 gap-5"
    >
      <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-xl border border-lux-cream/12 bg-lux-surface-1 p-1 sm:w-fit">
        <TabsTrigger value="informations" className={TRIGGER_CLASS_NAME}>
          <UserRoundIcon />
          Informations personnelles
        </TabsTrigger>
        <TabsTrigger value="securite" className={TRIGGER_CLASS_NAME}>
          <ShieldCheckIcon />
          Sécurité
        </TabsTrigger>
        <TabsTrigger value="activites" className={TRIGGER_CLASS_NAME}>
          <ActivityIcon />
          Mes activités
        </TabsTrigger>
      </TabsList>

      {/* `keepMounted` : changer d'onglet ne perd pas ce qui est en cours de saisie. */}
      <TabsContent value="informations" keepMounted>
        <PersonalInfoForm
          profile={profile}
          updatedAtLabel={profileUpdatedLabel}
        />
      </TabsContent>
      <TabsContent value="securite" keepMounted>
        <div className="grid items-start gap-5 xl:grid-cols-2">
          <ChangeEmailForm currentEmail={currentEmail} />
          <ChangePasswordForm passwordAgeLabel={passwordAgeLabel} />
        </div>
      </TabsContent>
      {/* Sans `keepMounted` : le journal n'est chargé qu'à l'ouverture de l'onglet. */}
      <TabsContent value="activites">
        <ActivitiesPanel userId={userId} />
      </TabsContent>
    </Tabs>
  )
}
