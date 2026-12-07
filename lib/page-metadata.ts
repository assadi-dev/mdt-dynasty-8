import { ENV } from "@/core/env"
import { Metadata } from "next"

export type PageProps<
    Params extends Record<string, string> = Record<string, never>,
    SearchParams extends Record<string, string | string[] | undefined> = Record<string, string | string[] | undefined>
> = {
    params: Promise<Params>
    searchParams: Promise<SearchParams>
}

// Ce qui vaut pour toute carte de partage du site. Une page qui définit son propre `openGraph` remplace celui du layout
// racine **en entier** (l'image du site comprise) : elle repart d'ici.
export const OPEN_GRAPH_SITE = {
    type: "website",
    locale: "fr_FR",
    siteName: ENV.APP_NAME,
} as const

type TitleMetadata = {
    title: string
    description?: string
    // L'adresse de référence d'une page publique (un chemin, rendu absolu par `metadataBase`) : ses variantes à paramètres
    // (recherche, filtres, tri) ne comptent alors que pour une page aux yeux d'un moteur de recherche.
    canonical?: string
    // L'image d'un lien partagé, à la place de la carte du site (`app/opengraph-image.tsx`).
    shareImage?: { url: string, alt: string }
}

export const generateTitleMetadata = ({ title, description, canonical, shareImage }: TitleMetadata): Metadata => {
    return {
        title: `${ENV.APP_NAME} ${title ? `- ${title}` : ''}`.trim(),
        description,
        ...(canonical && { alternates: { canonical } }),
        ...(shareImage && {
            openGraph: { ...OPEN_GRAPH_SITE, url: canonical, images: [shareImage] },
            twitter: { card: "summary_large_image", images: [shareImage] },
        }),
    }
}