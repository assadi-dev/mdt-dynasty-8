"use client"

import { BO_PHOTO_DROPZONE } from "@/components/shared/Inputs/bo-field"
import { PhotoUploader } from "@/components/shared/PhotoUploader/photo-uploader"
import type {
  PhotoItem,
  PhotoUploaderClassNames,
  PhotoUploaderLabels,
} from "@/components/shared/PhotoUploader/types"
import { DECORATOR } from "@/constants/decorator"
import {
  DECORATOR_WORK_MAX_SIZE,
  DECORATOR_WORKS_MAX,
} from "@/features/decorators/dto/schema"
import { UPLOAD_MIME_TYPES } from "@/features/uploads/dto/schema"

const ACCEPT = Object.keys(UPLOAD_MIME_TYPES)
// En mégaoctets ronds : `formatFileSize` écrirait « 2.0 Mo ».
const MAX_SIZE = `${DECORATOR_WORK_MAX_SIZE / (1024 * 1024)} Mo`
const T = DECORATOR.works.manage.photos
const LABELS: PhotoUploaderLabels = {
  ...T,
  dropFull: T.dropFull(DECORATOR_WORKS_MAX),
  dropFormats: T.dropFormats(MAX_SIZE),
  count: (count) => T.count(count, DECORATOR_WORKS_MAX),
  rejected: {
    ...T.rejected,
    size: (name) => T.rejected.size(name, MAX_SIZE),
    count: (name) => T.rejected.count(name, DECORATOR_WORKS_MAX),
  },
}

// Le dépôt des réalisations (`PhotoUploader` avec les règles et les textes de la feature), partagé par « Gérer les
// images » et la 4ᵉ étape du formulaire.
export function DecoratorWorksUploader({
  value,
  onChange,
  pageRows,
  classNames = BO_PHOTO_DROPZONE,
  disabled,
}: {
  value: PhotoItem[]
  onChange: (photos: PhotoItem[]) => void
  pageRows: number
  classNames?: PhotoUploaderClassNames
  disabled?: boolean
}) {
  return (
    <PhotoUploader
      value={value}
      onChange={onChange}
      accept={ACCEPT}
      maxFileSize={DECORATOR_WORK_MAX_SIZE}
      maxFiles={DECORATOR_WORKS_MAX}
      pageRows={pageRows}
      labels={LABELS}
      classNames={classNames}
      disabled={disabled}
    />
  )
}
