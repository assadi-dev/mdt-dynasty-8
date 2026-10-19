export type SaveUploadInput = {
  // La milliseconde de réception : le dossier et le fichier la portent. Si elle est déjà prise, le
  // repository prend la suivante.
  timestamp: number
  extension: string
  bytes: Uint8Array
}

export type SavedUpload = {
  // `{timestamp}/{timestamp}.{extension}`, avec le timestamp finalement retenu.
  savedPath: string
  key: string
}

export interface IUploadsWriteRepository {
  save(input: SaveUploadInput): Promise<SavedUpload>
}
