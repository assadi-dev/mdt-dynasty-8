"use client"

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  FileTextIcon,
  ImageIcon,
  XIcon,
} from "lucide-react"
import { useId } from "react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { FieldError } from "@/components/shared/Inputs/field-error"
import { InputField } from "@/components/shared/Inputs/input-field"
import { LUX_FIELD, LUX_TEXTAREA } from "@/components/shared/Inputs/lux-field"
import { TextareaField } from "@/components/shared/Inputs/textarea-field"
import { StepTransition } from "@/components/shared/Motion/step-transition"
import type { PhotoRejection } from "@/components/shared/PhotoUploader/types"
import { FormStepper } from "@/components/shared/Stepper/form-stepper"
import { Button } from "@/components/ui/button"
import { CLIENT_DOCUMENT } from "@/constants/client-document"
import {
  CLIENT_DOCUMENT_DESCRIPTION_MAX_LENGTH,
  CLIENT_DOCUMENT_MAX_FILES,
  CLIENT_DOCUMENT_MIME_TYPES,
  CLIENT_DOCUMENT_TITLE_MAX_LENGTH,
  type ClientDocumentMimeType,
} from "@/features/client-documents/dto/schema"
import { useModalLock } from "@/hooks/use-modal-lock"
import { cn } from "@/lib/utils"

import { useClientDocumentForm } from "../../hooks/use-client-document-form"
import { toDocumentSize } from "../../services/client-documents.utils"
import { ClientDocumentDropzone } from "./client-document-dropzone"

// Marge du conteneur des étapes : le halo de focus des champs n'est pas rogné sur les bords.
const STEP_INSET = 4
// Au-delà, les refus se résument : « … et 2 autres refusés. »
const REJECTIONS_SHOWN = 3

// « mandat_4598.pdf » → « mandat_4598 » : ce que devient le titre s'il reste vide.
const withoutExtension = (name: string) => name.replace(/\.[^.]+$/, "")

// Un fichier choisi : son icône, son nom, sa taille et son format. Avec `onRemove`, une croix le retire de la
// liste (première étape) ; sans, c'est un simple rappel (seconde étape). `error` : la raison pour laquelle le
// schéma le refuse (un fichier vide), sous son nom.
function SelectedFile({
  file,
  onRemove,
  error,
  disabled = false,
}: {
  file: File
  onRemove?: () => void
  error?: string
  disabled?: boolean
}) {
  const Icon = file.type.startsWith("image/") ? ImageIcon : FileTextIcon
  const format =
    CLIENT_DOCUMENT_MIME_TYPES[file.type as ClientDocumentMimeType] ?? ""

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-[12px] border border-lux-gold/50 bg-lux-ink p-3",
        error && "border-lux-alert-soft"
      )}
    >
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-lux-gold/16 text-lux-gold"
      >
        <Icon className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[13.5px] font-semibold text-lux-cream">
          {file.name}
        </span>
        <span className="text-xs text-lux-muted">
          {toDocumentSize(file.size)} · {format.toUpperCase()}
        </span>
        {error ? (
          <span role="alert" className="text-xs text-lux-alert-soft">
            {error}
          </span>
        ) : null}
      </div>
      {onRemove ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={CLIENT_DOCUMENT.form.removeFile(file.name)}
          disabled={disabled}
          onClick={onRemove}
          className="text-lux-muted hover:bg-lux-cream/8 hover:text-lux-cream dark:hover:bg-lux-cream/8"
        >
          <XIcon />
        </Button>
      ) : null}
    </div>
  )
}

// Les fichiers que la zone n'a pas pris, chacun avec sa raison (« anim.gif : format non accepté. »), les premiers
// seulement : le reste se résume.
function Rejections({ rejections }: { rejections: PhotoRejection[] }) {
  if (rejections.length === 0) return null
  const shown = rejections.slice(0, REJECTIONS_SHOWN)
  const hidden = rejections.length - shown.length

  return (
    <ul
      role="alert"
      className="flex flex-col gap-0.5 text-xs text-lux-alert-soft"
    >
      {shown.map(({ fileName, reason }, index) => (
        <li key={`${fileName}-${index}`}>
          {fileName} : {CLIENT_DOCUMENT.form.rejection[reason]}
        </li>
      ))}
      {hidden > 0 ? (
        <li>{CLIENT_DOCUMENT.form.rejectionsMore(hidden)}</li>
      ) : null}
    </ul>
  )
}

// Le formulaire d'ajout de documents, **multiple** (10 fichiers au plus) et en deux étapes repérées par des pastilles
// sans libellé :
//  1. les fichiers : la zone de dépôt, puis la liste de ceux qui sont choisis (une croix retire chacun), le décompte
//     « 3 / 10 fichiers » et, sous la zone, pourquoi certains fichiers n'ont pas été pris (format, poids, doublon,
//     trop de fichiers) ;
//  2. le titre et la description, facultatifs, de **chaque** fichier, rappelé au-dessus de ses champs ; un titre
//     laissé vide prend le nom du fichier.
// « Suivant » valide la liste avant d'avancer ; « Retour » revient sans rien perdre. Pas d'« Annuler » : la croix de
// la fenêtre la ferme (un clic à côté ne la ferme pas : `disablePointerDismissal`). Les fichiers partent un par un,
// la progression est sur le bouton ; la fenêtre ne se ferme pas pendant l'envoi (`useModalLock`).
export function ClientDocumentForm({
  clientId,
  onSuccess,
}: {
  clientId: string
  onSuccess: () => void
}) {
  const {
    form,
    files,
    intake,
    steps,
    onSubmit,
    submit,
    progress,
    isPending,
    removeFile,
  } = useClientDocumentForm({ clientId, onSuccess })
  useModalLock(isPending)
  const errorId = useId()

  const { fields } = files
  const isFull = fields.length >= CLIENT_DOCUMENT_MAX_FILES
  // « Choisissez au moins un fichier. » : l'erreur de la liste entière, pas d'un fichier.
  const errors = form.formState.errors.documents
  const listError = errors?.root?.message ?? errors?.message

  const stepContent = [
    <div key="files" className="flex flex-col gap-3">
      <ClientDocumentDropzone
        intake={intake}
        isFull={isFull}
        disabled={isPending}
        invalid={Boolean(listError) || intake.rejections.length > 0}
        describedBy={listError ? errorId : undefined}
      />
      <Rejections rejections={intake.rejections} />
      <FieldError
        id={errorId}
        message={listError}
        className="text-lux-alert-soft"
      />

      {fields.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold text-lux-text-soft">
            {CLIENT_DOCUMENT.form.count(
              fields.length,
              CLIENT_DOCUMENT_MAX_FILES
            )}
          </p>
          <ul
            aria-label={CLIENT_DOCUMENT.form.list}
            className="-m-1 flex max-h-[32vh] flex-col gap-2 overflow-y-auto p-1"
          >
            {fields.map((field, index) => (
              <li key={field.id}>
                <SelectedFile
                  file={field.file}
                  disabled={isPending}
                  error={errors?.[index]?.file?.message}
                  onRemove={() => removeFile(index)}
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>,

    <ul
      key="details"
      className="-m-1 flex max-h-[52vh] flex-col gap-4 overflow-y-auto p-1"
    >
      {fields.map((field, index) => (
        <li
          key={field.id}
          role="group"
          aria-label={field.file.name}
          className="flex flex-col gap-4"
        >
          <SelectedFile file={field.file} />
          <InputField
            control={form.control}
            name={`documents.${index}.title`}
            label={CLIENT_DOCUMENT.form.titleLabel}
            autoComplete="off"
            maxLength={CLIENT_DOCUMENT_TITLE_MAX_LENGTH}
            placeholder={withoutExtension(field.file.name)}
            {...LUX_FIELD}
          />
          <TextareaField
            control={form.control}
            name={`documents.${index}.description`}
            label={CLIENT_DOCUMENT.form.descriptionLabel}
            rows={2}
            maxLength={CLIENT_DOCUMENT_DESCRIPTION_MAX_LENGTH}
            placeholder={CLIENT_DOCUMENT.form.descriptionPlaceholder}
            {...LUX_TEXTAREA}
          />
        </li>
      ))}
    </ul>,
  ]

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <FormStepper
        label={CLIENT_DOCUMENT.form.steps.label}
        names={CLIENT_DOCUMENT.form.steps.names}
        current={steps.current}
        reached={steps.reached}
        onSelect={steps.goTo}
      />

      <StepTransition
        stepKey={steps.current}
        direction={steps.direction}
        inset={STEP_INSET}
      >
        {stepContent[steps.current]}
      </StepTransition>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {!steps.isFirst ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => steps.previous()}
            disabled={isPending}
            className="h-10 rounded-md px-5"
          >
            <ArrowLeftIcon />
            {CLIENT_DOCUMENT.button.back}
          </Button>
        ) : null}
        {/* Deux boutons distincts (`key`), tous deux `button` : React ne réutilise pas l'élément de « Suivant »
            pour le bouton d'envoi. Sinon le clic sur « Suivant », dont la validation est asynchrone, pouvait finir
            sur un bouton devenu `submit` et envoyer le formulaire dès l'arrivée à la dernière étape. */}
        {steps.isLast ? (
          <Button
            key="submit"
            type="button"
            onClick={() => submit()}
            disabled={isPending || fields.length === 0}
            className="h-10 rounded-md px-5 font-semibold"
          >
            {isPending ? <LoaderSpinner /> : <CheckIcon />}
            {isPending
              ? progress && progress.total > 1
                ? CLIENT_DOCUMENT.button.progress(progress.done, progress.total)
                : CLIENT_DOCUMENT.button.saving
              : CLIENT_DOCUMENT.button.save}
          </Button>
        ) : (
          <Button
            key="next"
            type="button"
            onClick={() => steps.next()}
            className="h-10 rounded-md px-5 font-semibold"
          >
            {CLIENT_DOCUMENT.button.next}
            <ArrowRightIcon />
          </Button>
        )}
      </div>
    </form>
  )
}
