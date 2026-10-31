// Barrel des schémas Drizzle : chaque table vit dans son fichier (`<table>.ts`) et
// exporte ses types `<Table>SqlInfer` / `<Table>SqlInsert` (cf. convention-code-metier.md).
// Ce fichier est lu par drizzle-kit, par le client `@/db` et par l'adapter Better Auth.
export * from "./auth"
export * from "./bookmarks"
export * from "./clients"
export * from "./clients-with-counts"
export * from "./decorators"
export * from "./employee-suspensions"
export * from "./employees"
export * from "./medias"
export * from "./properties"
export * from "./property-categories"
export * from "./property-photos"
export * from "./property-types"
export * from "./roles"
export * from "./sale-locations"
export * from "./taxes"
export * from "./transaction-types"
