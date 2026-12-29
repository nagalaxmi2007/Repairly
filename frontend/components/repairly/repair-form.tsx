'use client'

import { useEffect, useId, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { AlertCircle, ImagePlus, Loader2, ScanSearch, Sparkles, X } from 'lucide-react'
import {
  ALLOWED_IMAGE_TYPES,
  MAX_DESCRIPTION,
  MAX_IMAGE_BYTES,
  MAX_IMAGE_MB,
  MIN_DESCRIPTION,
} from '@/lib/repairly'
import { cn } from '@/lib/utils'

export type RepairFormValues = {
  description: string
  image: File | null
  language: string
}

const EXAMPLES = [
  {
    label: 'Humming fan',
    text: 'My ceiling fan makes a loud humming sound and spins slower than before, even on full speed.',
  },
  {
    label: 'Leaking tap',
    text: 'The kitchen tap keeps dripping even when it is fully closed, and water collects around its base.',
  },
  {
    label: 'Loose chair leg',
    text: 'One leg of my wooden dining chair has come loose and the chair wobbles when I sit on it.',
  },
]

const LANGUAGES = [
  'English',
  'Hindi',
  'Bengali',
  'Marathi',
  'Tamil',
  'Telugu',
  'Kannada',
  'Malayalam',
  'Gujarati',
  'Punjabi',
  'Odia',
  'Urdu',
]

type Props = {
  busy: boolean
  error: string | null
  onSubmit: (values: RepairFormValues) => void
}

export function RepairForm({ busy, error, onSubmit }: Props) {
  const ids = { desc: useId(), descError: useId(), photo: useId(), photoError: useId(), lang: useId() }
  const [description, setDescription] = useState('')
  const [image, setImage] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [language, setLanguage] = useState('')
  const [dragging, setDragging] = useState(false)
  const [descError, setDescError] = useState<string | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const textarea = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  function pickFile(file: File | undefined | null) {
    setPhotoError(null)
    if (!file) return
    if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
      setPhotoError('Please choose a JPEG, PNG, or WebP image.')
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setPhotoError(`That photo is larger than ${MAX_IMAGE_MB} MB. Please choose a smaller one.`)
      return
    }
    setImage(file)
    setPreview(URL.createObjectURL(file))
  }

  function clearFile() {
    setImage(null)
    setPreview(null)
    setPhotoError(null)
    if (fileInput.current) fileInput.current.value = ''
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragging(false)
    if (!busy) pickFile(e.dataTransfer.files?.[0])
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    const trimmed = description.trim()
    if (trimmed.length < MIN_DESCRIPTION) {
      setDescError(`Please describe the issue in at least ${MIN_DESCRIPTION} characters.`)
      textarea.current?.focus()
      return
    }
    if (trimmed.length > MAX_DESCRIPTION) {
      setDescError(`Description must be ${MAX_DESCRIPTION} characters or fewer.`)
      textarea.current?.focus()
      return
    }
    setDescError(null)
    onSubmit({ description: trimmed, image, language })
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-6 rounded-3xl border bg-card p-5 shadow-lift sm:p-8"
    >
      <div className="flex flex-col gap-3">
        <label htmlFor={ids.desc} className="font-display text-lg font-bold">
          What&apos;s broken? <span className="text-primary">*</span>
          <span className="sr-only"> (required)</span>
        </label>
        <textarea
          ref={textarea}
          id={ids.desc}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value)
            if (descError) setDescError(null)
          }}
          minLength={MIN_DESCRIPTION}
          maxLength={MAX_DESCRIPTION}
          rows={5}
          disabled={busy}
          required
          aria-invalid={descError ? true : undefined}
          aria-describedby={descError ? ids.descError : undefined}
          placeholder="e.g. My ceiling fan wobbles and makes a grinding noise on high speed."
          className={cn(
            'min-h-36 w-full resize-y rounded-2xl border bg-background px-4 py-3.5 text-base leading-relaxed transition-colors placeholder:text-muted-foreground/80 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:outline-none disabled:opacity-60',
            descError && 'border-destructive',
          )}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Example problems">
            <Sparkles className="size-4 text-muted-foreground" aria-hidden="true" />
            {EXAMPLES.map((ex) => (
              <button
                key={ex.label}
                type="button"
                disabled={busy}
                onClick={() => {
                  setDescription(ex.text)
                  setDescError(null)
                  textarea.current?.focus()
                }}
                className="rounded-full border bg-background px-3 py-1.5 text-sm font-medium transition-colors hover:border-primary hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
              >
                {ex.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-muted-foreground tabular-nums" aria-hidden="true">
            {description.length}/{MAX_DESCRIPTION}
          </span>
        </div>
        {descError && (
          <p id={ids.descError} className="flex items-center gap-1.5 text-sm font-medium text-destructive">
            <AlertCircle className="size-4" aria-hidden="true" />
            {descError}
          </p>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_220px]">
        <div className="flex flex-col gap-3">
          <span id={ids.photo} className="text-sm font-semibold">
            Photo <span className="font-normal text-muted-foreground">(optional)</span>
          </span>
          {preview && image ? (
            <div className="flex items-center gap-4 rounded-2xl border bg-background p-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
              <img src={preview} alt="Preview of the photo you selected" className="size-20 rounded-xl object-cover" />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="truncate text-sm font-medium">{image.name}</p>
                <p className="text-xs text-muted-foreground">{(image.size / 1024 / 1024).toFixed(1)} MB</p>
              </div>
              <button
                type="button"
                onClick={clearFile}
                disabled={busy}
                className="flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Remove photo"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault()
                if (!busy) setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={cn(
                'relative flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed bg-background px-4 py-6 text-center transition-colors focus-within:border-primary',
                dragging ? 'border-primary bg-accent' : 'hover:border-primary/60',
              )}
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <ImagePlus className="size-5" aria-hidden="true" />
              </span>
              <p className="text-sm">
                <span className="font-semibold text-primary">Upload a photo</span>
                <span className="text-muted-foreground"> or drag it here</span>
              </p>
              <p className="text-xs text-muted-foreground">JPEG, PNG, WebP · up to {MAX_IMAGE_MB} MB</p>
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                disabled={busy}
                aria-labelledby={ids.photo}
                aria-describedby={photoError ? ids.photoError : undefined}
                onChange={(e) => pickFile(e.target.files?.[0])}
                className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
              />
            </div>
          )}
          {photoError && (
            <p id={ids.photoError} className="flex items-center gap-1.5 text-sm font-medium text-destructive">
              <AlertCircle className="size-4" aria-hidden="true" />
              {photoError}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <label htmlFor={ids.lang} className="text-sm font-semibold">
            Answer language
          </label>
          <select
            id={ids.lang}
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            disabled={busy}
            className="h-12 w-full rounded-2xl border bg-background px-4 text-base focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:outline-none disabled:opacity-60"
          >
            <option value="">Auto</option>
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <p className="text-xs leading-relaxed text-muted-foreground">Auto replies in the language you write in.</p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm"
        >
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <p className="font-semibold text-destructive">Couldn&apos;t get a repair plan</p>
            <p className="leading-relaxed">{error}</p>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-primary px-6 font-display text-lg font-bold text-primary-foreground shadow-soft transition-all hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="size-5 animate-spin" aria-hidden="true" />
          ) : (
            <ScanSearch className="size-5" aria-hidden="true" />
          )}
          {busy ? 'Diagnosing…' : 'Diagnose'}
        </button>
      </div>
    </form>
  )
}
