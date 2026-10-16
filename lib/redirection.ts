import { headers } from "next/headers"
import { auth } from "./auth"
import { redirect } from "next/navigation"
import { connection } from "next/server"

import { AccountsServicesImpl } from "@/features/accounts/services"
import { ROUTES } from "./routes"

export async function redirectNoAuth(): Promise<void> {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session) redirect("/connexion")
}

// Garde de premier lancement, à appeler depuis un layout : tant qu'aucun compte Admin
// (rôle `system`) n'existe en base, on redirige vers la création de l'Admin.
// Jamais mise en cache : `connection()` sort le layout du prérendu. Sans lui, un layout qui
// n'appelle ni `headers()` ni `cookies()` est rendu à la compilation et la réponse de la
// base resterait figée. À poser sur un layout qui NE couvre PAS `ROUTES.createAdmin`,
// sinon la redirection boucle.
// Un layout ne se rend pas à chaque navigation côté client : le contrôle joue au
// chargement de la page, pas à chaque changement de lien interne.
export async function redirectIfNoAdminAccount(): Promise<void> {
    await connection()
    if (await AccountsServicesImpl.hasAdminAccount()) return
    redirect(ROUTES.createAdmin)
}

// Garde inverse, pour le layout de la création du premier Admin : la page n'existe que
// tant qu'aucun compte Admin (rôle `system`) n'est en base ; dès qu'il y en a un, on
// renvoie vers la connexion. Même règle de cache que `redirectIfNoAdminAccount`.
// Défense en profondeur : `AccountsServicesImpl.bootstrapAdmin` refuse aussi s'il existe
// déjà un Admin, la garde ne remplace pas ce contrôle.
export async function redirectIfAdminAccountExists(): Promise<void> {
    await connection()
    if (!(await AccountsServicesImpl.hasAdminAccount())) return
    redirect(ROUTES.signIn)
}


export async function redirectNoAdmin(): Promise<void> {
    const session = await auth.api.getSession({ headers: await headers() })
   redirect("/unauthorized")
}

export async function redirectNoAccessToThisRoute(): Promise<void> {
       redirect("/unauthorized")

}

    

// Garde de la page de connexion : si la requête porte déjà une session valide, on renvoie
// vers le tableau de bord. Sans session (ou cookie périmé), la page s'affiche normalement.
export async function isAlreadyLogged(): Promise<void> {
    const session = await auth.api.getSession({ headers: await headers() })
    if (session) redirect(ROUTES.dashboard)
}