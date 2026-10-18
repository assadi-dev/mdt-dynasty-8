import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"
import { Metadata } from "next"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.trombinoscope.label,
    description: APP_PAGES.trombinoscope.description,
  })
}

export default function TrombinoscopePage() {
  return <div>{APP_PAGES.trombinoscope.label}</div>
}
