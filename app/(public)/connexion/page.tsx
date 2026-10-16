import { generateTitleMetadata } from "@/lib/page-metadata"
import { Metadata } from "next"

export function generateMetadata(): Metadata {
    return generateTitleMetadata({
        title: "Connexion",
    })
}


export default async function ConnexionPage() {
    return (
        <main>
            <p>Connexion</p>
        </main>
    )
}