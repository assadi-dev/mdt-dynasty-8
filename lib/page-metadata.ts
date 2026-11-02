import { ENV } from "@/core/env"
import { Metadata } from "next"

export type PageProps<
    Params extends Record<string, string> = Record<string, never>,
    SearchParams extends Record<string, string | string[] | undefined> = Record<string, string | string[] | undefined>
> = {
    params: Promise<Params>
    searchParams: Promise<SearchParams>
}

// Pages qui demandent une connexion (et création du premier Admin) : jamais indexées.
// Posé par le layout du groupe, hérité par toutes ses pages (cf. `app/robots.ts`).
export const NO_INDEX_METADATA: Metadata = {
    robots: { index: false, follow: false },
}

export const generateTitleMetadata =({ title, description }: { title: string, description?: string }): Metadata => {
    return {
        title: `${ENV.APP_NAME} ${title ? `- ${title}` : ''}`.trim(),
        description,
    }
}