import { generateTitleMetadata, PageProps } from "@/lib/page-metadata"
import { Metadata } from "next"

type ClientProfilePageProps = PageProps<{ id: string }>

export async function generateMetadata({
  params,
}: ClientProfilePageProps): Promise<Metadata> {
  const { id } = await params
  return generateTitleMetadata({ title: `Profil de ${id}` })
}

export default async function ClientProfilePage({
  params,
}: ClientProfilePageProps) {
  const { id } = await params

  const clientName = id

  return (
    <div>
      <h1>{clientName}</h1>
    </div>
  )
}
