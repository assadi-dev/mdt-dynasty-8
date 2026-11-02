import { Button } from "@/components/ui/button"
import { APP_PAGES } from "@/core/page-and-routes"
import { redirect } from "next/navigation"

export default function Page() {
  redirect(APP_PAGES.dashboard.path)
  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <div className="flex max-w-md min-w-0 flex-col gap-4 text-sm leading-loose">
        <h1 className="text-2xl font-semibold">Dynasty 8</h1>
        <p className="text-muted-foreground">
          Projet initialisé : Next.js 16, shadcn/ui (Base UI), Tailwind v4.
        </p>
        <Button className="self-start">Découvrir</Button>
      </div>
    </main>
  )
}
