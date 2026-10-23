export type SaveUploadInput = {
  // La milliseconde de réception : le dossier et le fichier la portent. Si elle est déjà prise, le
  // repository prend la suivante.
  timestamp: number
  extension: string
  bytes: Uint8Array
}

export type SavedUpload = {
  // Le nom du fichier, `{timestamp}.{extension}`, avec le timestamp finalement retenu : la fin de sa clé de
  // stockage (le service y met le dossier devant).
  key: string
  // Son chemin sur le disque, relatif au dossier d'attente : `{timestamp}/{timestamp}.{extension}`.
  savedPath: string
}

export interface IUploadsWriteRepository {
  save(input: SaveUploadInput): Promise<SavedUpload>
}
