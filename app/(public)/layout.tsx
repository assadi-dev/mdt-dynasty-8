// Pages publiques : thème V4 « lux » (maquette/design-tokens-v4.md). Les composants
// shadcn y prennent la palette lux via les variables redéfinies sous `.theme-lux`.
export default function PublicLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <div className="theme-lux min-h-svh">{children}</div>
}
