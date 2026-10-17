import { generateTitleMetadata } from "@/lib/page-metadata"
import { Metadata } from "next"

export const metadata: Metadata = generateTitleMetadata({ title: "Clients" })

export default async function ClientsPage() {
  return <div>Clients</div>
}
