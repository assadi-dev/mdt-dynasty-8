import { redirectNoAuth } from "@/lib/redirection"

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
    await redirectNoAuth()
    return <>{children}</>
}