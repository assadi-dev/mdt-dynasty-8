import { PagePlaceholder } from "@/app/(public)/catalog/components/page-placeholder"
import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"
import { Metadata } from "next"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.audit.label,
    description: APP_PAGES.audit.description,
  })
}

const description =
  "Cette page est en préparation. Retrouvez bientôt ici l'ensemble des adresses de l'agence."

export default async function AuditLogsPage() {
  return (
    <PagePlaceholder
      eyebrow={APP_PAGES.audit.label}
      title={""}
      accent={APP_PAGES.audit.label}
      description={description}
      classNames={{ main: "max-h-svh min-h-[12rem]" }}
    />
  )
}
