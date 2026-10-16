import { generateTitleMetadata } from "@/lib/page-metadata"
import { Metadata } from "next"

export const metadata:Metadata = generateTitleMetadata({
    title: "Tableau de bord",
})

export default async function DashboardPage() {
    return (
        <main>
            <p>Dashboard</p>
        </main>
    )
}