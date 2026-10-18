import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"
import { Metadata } from "next"

export async function generateMetadata(): Promise<Metadata> {
  return generateTitleMetadata({
    title: APP_PAGES.propertiesEditor.label,
  })
}

export default async function PropertiesEditorPage() {
  return <div>{APP_PAGES.propertiesEditor.label}</div>
}
