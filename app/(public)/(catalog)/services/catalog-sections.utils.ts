import { CATALOG_SECTIONS, type CatalogSection } from "@/constants/catalog"

// Une section de l'accueil est-elle activée ? Aujourd'hui un réglage du code (`CATALOG_SECTIONS`). **Async dès
// maintenant** : le jour où le back-office les pilote (réglage lu en base), seul ce corps change, les sections qui
// l'appellent (`await isCatalogSectionEnabled("selection")`) restent telles quelles.
export async function isCatalogSectionEnabled(section: CatalogSection) {
  return CATALOG_SECTIONS[section]
}
