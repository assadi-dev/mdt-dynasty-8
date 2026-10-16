import { headers } from "next/headers"
import { auth } from "./auth"
import { redirect } from "next/navigation"

export async function redirectNoAuth(): Promise<void> {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session) redirect("/connexion")
}


export async function redirectNoAdmin(): Promise<void> {
    const session = await auth.api.getSession({ headers: await headers() })
   redirect("/unauthorized")
}

export async function redirectNoAccessToThisRoute(): Promise<void> {
       redirect("/unauthorized")

}

    