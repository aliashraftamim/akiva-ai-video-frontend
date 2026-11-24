"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { AlertCircle, Check, Upload } from "lucide-react";
import { BoxAccentBar, BoxBanner, BoxCta, BoxHighlights, BoxText } from "@/components/box-card";
import { api, isApiError, type BoxAccent } from "@/lib/api";
import {
  BOX_ACCENT_NAMES,
  BOX_ACCENTS,
  MAX_BOX_CTA_LENGTH,
  MAX_BOX_HIGHLIGHT_LENGTH,
  MAX_BOX_HIGHLIGHTS,
} from "@/lib/box-style";
import {
  boxNameError,
  boxTextError,
  boxUrlError,
  MAX_BOX_DESCRIPTION_LENGTH as MAX_DESCRIPTION_LENGTH,
  MAX_BOX_NAME_LENGTH as MAX_NAME_LENGTH,
  MAX_BOX_TAGLINE_LENGTH as MAX_TAGLINE_LENGTH,
  normalizeBoxText,
} from "@/lib/box-validation";
import { cn } from "@/lib/utils";

// Same limits as POST /api/v1/boxes (backend upload-banner.ts); text rules live in
// box-validation.ts.
const MAX_UPLOAD_MB = 5;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

type Field = "banner" | "name" | "url" | "tagline" | "description" | "accent" | "highlights" | "cta";
type Errors = Partial<Record<Field, string>>;

/** API field name → form field. */
const API_FIELDS: Record<string, Field> = {
  banner: "banner",
  name: "name",
  websiteUrl: "url",
  tagline: "tagline",
  description: "description",
  accentColor: "accent",
  highlights: "highlights",
  ctaLabel: "cta",
};

function validate(
  { name, url, tagline, description }: { name: string; url: string; tagline: string; description: string },
  file: File | null,
): Errors {
  const errors: Errors = {};
  if (!file) errors.banner = "Upload a banner image.";
  else if (!ACCEPTED_TYPES.includes(file.type)) errors.banner = "Use a JPEG, PNG or WebP image.";
  else if (file.size > MAX_UPLOAD_MB * 1024 * 1024)
    errors.banner = `The image must be ${MAX_UPLOAD_MB} MB or smaller.`;

  const nameError = boxNameError(name);
  if (nameError) errors.name = nameError;
  const urlError = boxUrlError(url);
  if (urlError) errors.url = urlError;
  const taglineError = boxTextError(tagline, MAX_TAGLINE_LENGTH, "tagline");
  if (taglineError) errors.tagline = taglineError;
  const descriptionError = boxTextError(description, MAX_DESCRIPTION_LENGTH, "description");
  if (descriptionError) errors.description = descriptionError;
  return errors;
}

/** Turns a failed submission into field errors and/or a message for the whole form. */
function describeFailure(error: unknown): { fields: Errors; form?: string } {
  if (!isApiError(error)) return { fields: {}, form: "Something went wrong. Please try again." };

  if (error.status === 413) {
    return { fields: { banner: `The image must be ${MAX_UPLOAD_MB} MB or smaller.` } };
  }
  if (error.isRateLimited) {
    return {
      fields: {},
      form: "You have submitted several boxes recently. Please try again in an hour.",
    };
  }

  const fields: Errors = {};
  for (const [apiField, messages] of Object.entries(error.fieldErrors)) {
    const field = API_FIELDS[apiField];
    if (field && messages?.[0]) fields[field] = messages[0];
  }
  if (Object.keys(fields).length > 0) return { fields };

  if (error.status === 0) return { fields: {}, form: error.message };
  return { fields: {}, form: "We could not accept this submission. Please try again later." };
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 flex items-center gap-1.5 text-[13px] text-destructive">
      <AlertCircle className="size-3.5" aria-hidden="true" />
      {message}
    </p>
  );
}

const HIGHLIGHT_EXAMPLES = ["e.g. 4K export", "e.g. Free trial", "e.g. No watermark"];

const inputClass =
  "h-12 w-full rounded-xl border border-neutral-300 bg-background px-3.5 text-base outline-none placeholder:text-muted-foreground focus:border-brand focus:ring-3 focus:ring-brand/15 aria-invalid:border-destructive dark:border-input";

export function SubmitBoxForm() {
  const ids = useId();
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [accentColor, setAccentColor] = useState<BoxAccent | null>(null);
  const [highlights, setHighlights] = useState<string[]>(() => Array(MAX_BOX_HIGHLIGHTS).fill(""));
  const [ctaLabel, setCtaLabel] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  // Release the last preview URL when the form unmounts.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function selectFile(next: File | null) {
    setFile(next);
    setPreviewUrl(next ? URL.createObjectURL(next) : null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const nextErrors = validate({ name, url, tagline, description }, file);
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0 || !file) return;

    const honeypot = new FormData(event.currentTarget).get("hp_check");
    setSubmitting(true);
    try {
      await api.submitBox({
        name: name.trim(),
        websiteUrl: url.trim(),
        tagline: normalizeBoxText(tagline),
        description: normalizeBoxText(description),
        accentColor: accentColor ?? undefined,
        highlights: highlights.map(normalizeBoxText).filter(Boolean),
        ctaLabel: normalizeBoxText(ctaLabel),
        banner: file,
        website: typeof honeypot === "string" ? honeypot : "",
      });
      setDone(true);
    } catch (error) {
      const failure = describeFailure(error);
      setErrors(failure.fields);
      setFormError(failure.form ?? null);
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setName("");
    setUrl("");
    setTagline("");
    setDescription("");
    setAccentColor(null);
    setHighlights(Array(MAX_BOX_HIGHLIGHTS).fill(""));
    setCtaLabel("");
    selectFile(null);
    setErrors({});
    setFormError(null);
    setDone(false);
  }

  if (done) {
    return (
      <div
        role="status"
        className="mt-10 flex flex-wrap items-center gap-8 rounded-2xl border bg-card px-6 py-10 sm:px-10"
      >
        <span className="flex size-14 flex-none items-center justify-center rounded-full bg-green-100 text-green-800">
          <Check className="size-6.5" strokeWidth={2.4} aria-hidden="true" />
        </span>
        <div className="flex-[1_1_420px]">
          <h2 className="font-heading text-2xl font-semibold">Thanks — your box is pending review</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            Once approved, it appears in the collection. Help others find it: share APVID.COM
            with your audience.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-xl bg-foreground px-4 font-semibold text-background hover:opacity-85"
          >
            Browse the collection
          </Link>
          <button
            type="button"
            onClick={reset}
            className="h-11 rounded-xl border px-4 font-semibold hover:bg-muted"
          >
            Add another box
          </button>
        </div>
      </div>
    );
  }

  const displayDomain = url.replace(/^https?:\/\//, "") || "yourwebsite.com";

  return (
    <div className="mt-10 flex flex-wrap items-start gap-8">
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex min-w-0 flex-[999_1_520px] flex-col gap-6 rounded-2xl border bg-card p-6 sm:p-8"
      >
        <div>
          <span id={`${ids}-banner-label`} className="mb-2 block text-[15px] font-semibold">
            Banner image
          </span>
          <label
            htmlFor={`${ids}-banner`}
            className={cn(
              "flex aspect-[16/6] cursor-pointer flex-col items-center justify-center gap-2.5 rounded-xl border-[1.5px] border-dashed border-neutral-400 bg-muted/40 p-4 text-center transition-colors hover:bg-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand",
              errors.banner && "border-destructive",
            )}
          >
            <span className="flex size-11 items-center justify-center rounded-xl bg-muted">
              <Upload className="size-5.5" aria-hidden="true" />
            </span>
            <span className="text-[15px]">
              {file ? (
                <>
                  <strong className="font-semibold">{file.name}</strong> — click to change
                </>
              ) : (
                <>
                  <strong className="font-semibold">Click to upload</strong> a banner
                </>
              )}
            </span>
            <span className="text-[13px] text-muted-foreground">
              JPEG, PNG or WebP · up to {MAX_UPLOAD_MB} MB · shown at 16:9
            </span>
            <input
              id={`${ids}-banner`}
              type="file"
              accept={ACCEPTED_TYPES.join(",")}
              aria-labelledby={`${ids}-banner-label`}
              aria-invalid={!!errors.banner}
              aria-describedby={errors.banner ? `${ids}-banner-error` : undefined}
              onChange={(event) => selectFile(event.target.files?.[0] ?? null)}
              className="sr-only"
            />
          </label>
          <FieldError id={`${ids}-banner-error`} message={errors.banner} />
        </div>

        <div>
          <label htmlFor={`${ids}-name`} className="mb-2 block text-[15px] font-semibold">
            Name
          </label>
          <input
            id={`${ids}-name`}
            type="text"
            maxLength={MAX_NAME_LENGTH}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Frameforge"
            aria-invalid={!!errors.name}
            aria-describedby={`${ids}-name-hint${errors.name ? ` ${ids}-name-error` : ""}`}
            className={inputClass}
          />
          <p id={`${ids}-name-hint`} className="mt-1.5 text-[13px] text-muted-foreground">
            Your tool, studio or channel name. Up to {MAX_NAME_LENGTH} characters.
          </p>
          <FieldError id={`${ids}-name-error`} message={errors.name} />
        </div>

        <div>
          <label htmlFor={`${ids}-url`} className="mb-2 block text-[15px] font-semibold">
            Website URL
          </label>
          <input
            id={`${ids}-url`}
            type="url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://"
            aria-invalid={!!errors.url}
            aria-describedby={errors.url ? `${ids}-url-error` : undefined}
            className={inputClass}
          />
          <FieldError id={`${ids}-url-error`} message={errors.url} />
        </div>

        <div>
          <label htmlFor={`${ids}-tagline`} className="mb-2 block text-[15px] font-semibold">
            Tagline <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <input
            id={`${ids}-tagline`}
            type="text"
            maxLength={MAX_TAGLINE_LENGTH}
            value={tagline}
            onChange={(event) => setTagline(event.target.value)}
            placeholder="e.g. Cinematic AI video from a single prompt"
            aria-invalid={!!errors.tagline}
            aria-describedby={`${ids}-tagline-hint${errors.tagline ? ` ${ids}-tagline-error` : ""}`}
            className={inputClass}
          />
          <p id={`${ids}-tagline-hint`} className="mt-1.5 text-[13px] text-muted-foreground">
            One line that makes people want to click. Up to {MAX_TAGLINE_LENGTH} characters.
          </p>
          <FieldError id={`${ids}-tagline-error`} message={errors.tagline} />
        </div>

        <div>
          <label htmlFor={`${ids}-description`} className="mb-2 block text-[15px] font-semibold">
            Short description <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <textarea
            id={`${ids}-description`}
            rows={3}
            maxLength={MAX_DESCRIPTION_LENGTH}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="What it does and who it is for."
            aria-invalid={!!errors.description}
            aria-describedby={`${ids}-description-hint${errors.description ? ` ${ids}-description-error` : ""}`}
            className={cn(inputClass, "h-auto resize-none py-3")}
          />
          <p id={`${ids}-description-hint`} className="mt-1.5 text-[13px] text-muted-foreground">
            {description.length}/{MAX_DESCRIPTION_LENGTH} characters.
          </p>
          <FieldError id={`${ids}-description-error`} message={errors.description} />
        </div>

        <fieldset className="flex flex-col gap-5 rounded-xl border p-4 sm:p-5">
          <legend className="px-1.5 text-[15px] font-semibold">
            Style your box <span className="font-normal text-muted-foreground">(optional)</span>
          </legend>
          <p className="-mt-2 text-[13px] text-muted-foreground">
            Make your box stand out. Check the live preview as you go.
          </p>

          <div role="radiogroup" aria-labelledby={`${ids}-accent-label`}>
            <span id={`${ids}-accent-label`} className="mb-2 block text-sm font-semibold">
              Colour
            </span>
            <div className="flex flex-wrap gap-2">
              {[null, ...BOX_ACCENT_NAMES].map((name) => {
                const selected = accentColor === name;
                return (
                  <button
                    key={name ?? "default"}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setAccentColor(name)}
                    className={cn(
                      "inline-flex h-9 items-center gap-2 rounded-full border px-3 text-sm transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                      selected && "border-foreground bg-muted font-semibold",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="size-4 rounded-full border bg-foreground"
                      style={name ? { backgroundColor: BOX_ACCENTS[name].accent } : undefined}
                    />
                    {name ? BOX_ACCENTS[name].label : "Default"}
                  </button>
                );
              })}
            </div>
            <FieldError id={`${ids}-accent-error`} message={errors.accent} />
          </div>

          <div>
            <span className="mb-2 block text-sm font-semibold">Highlights</span>
            <div className="flex flex-col gap-2">
              {highlights.map((value, index) => (
                <input
                  key={index}
                  type="text"
                  maxLength={MAX_BOX_HIGHLIGHT_LENGTH}
                  value={value}
                  onChange={(event) =>
                    setHighlights((current) => current.map((item, i) => (i === index ? event.target.value : item)))
                  }
                  placeholder={HIGHLIGHT_EXAMPLES[index]}
                  aria-label={`Highlight ${index + 1}`}
                  aria-invalid={!!errors.highlights}
                  aria-describedby={`${ids}-highlights-hint${errors.highlights ? ` ${ids}-highlights-error` : ""}`}
                  className={cn(inputClass, "h-11")}
                />
              ))}
            </div>
            <p id={`${ids}-highlights-hint`} className="mt-1.5 text-[13px] text-muted-foreground">
              Up to {MAX_BOX_HIGHLIGHTS} short points, {MAX_BOX_HIGHLIGHT_LENGTH} characters each.
            </p>
            <FieldError id={`${ids}-highlights-error`} message={errors.highlights} />
          </div>

          <div>
            <label htmlFor={`${ids}-cta`} className="mb-2 block text-sm font-semibold">
              Button text
            </label>
            <input
              id={`${ids}-cta`}
              type="text"
              maxLength={MAX_BOX_CTA_LENGTH}
              value={ctaLabel}
              onChange={(event) => setCtaLabel(event.target.value)}
              placeholder="Visit site"
              aria-invalid={!!errors.cta}
              aria-describedby={`${ids}-cta-hint${errors.cta ? ` ${ids}-cta-error` : ""}`}
              className={cn(inputClass, "h-11")}
            />
            <p id={`${ids}-cta-hint`} className="mt-1.5 text-[13px] text-muted-foreground">
              e.g. &ldquo;Try free&rdquo;. Up to {MAX_BOX_CTA_LENGTH} characters.
            </p>
            <FieldError id={`${ids}-cta-error`} message={errors.cta} />
          </div>
        </fieldset>

        {/* Honeypot: hidden from people, bots tend to fill it. Its name/label must not look like
            anything browser autofill knows (company, email, address…): Chrome ignores
            autocomplete="off" and would fill it for real users, who then get rejected as bots. */}
        <div aria-hidden="true" className="absolute -left-[10000px] size-px overflow-hidden">
          <label htmlFor={`${ids}-hp`}>Leave this empty</label>
          <input id={`${ids}-hp`} name="hp_check" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        {formError && (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 flex-none" aria-hidden="true" />
            {formError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-6">
          <p className="max-w-90 text-[13px] text-muted-foreground">
            By submitting, you confirm you may share this banner and link publicly.
          </p>
          <button
            type="submit"
            disabled={submitting}
            aria-busy={submitting}
            className="h-12 rounded-xl bg-foreground px-6 font-semibold text-background transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-wait disabled:opacity-60"
          >
            {submitting ? "Submitting…" : "Submit for review"}
          </button>
        </div>
      </form>

      <aside aria-label="Preview" className="flex flex-[1_1_300px] flex-col gap-5">
        <div>
          <p className="mb-2.5 text-[13px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
            Live preview
          </p>
          <div className="overflow-hidden rounded-2xl border bg-card">
            <BoxAccentBar accentColor={accentColor} />
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- local blob preview
              <img src={previewUrl} alt="" className="aspect-video w-full object-cover" />
            ) : (
              <BoxBanner name={name || "Your box"} className="flex items-center justify-center">
                <span className="text-sm text-muted-foreground">Your banner appears here</span>
              </BoxBanner>
            )}
            <div className="px-4 pt-3.5 pb-4">
              <div className="font-semibold">{name || "Your box name"}</div>
              <div className="mt-0.5 truncate text-sm text-muted-foreground">{displayDomain}</div>
              <BoxText tagline={normalizeBoxText(tagline)} description={normalizeBoxText(description)} />
              <BoxHighlights highlights={highlights.map(normalizeBoxText)} accentColor={accentColor} />
              <BoxCta ctaLabel={normalizeBoxText(ctaLabel)} accentColor={accentColor} />
            </div>
          </div>
        </div>
        <div className="rounded-2xl border bg-card p-5">
          <h2 className="mb-3 font-semibold">What happens next</h2>
          <ol className="list-decimal space-y-1 pl-5 text-sm leading-relaxed text-muted-foreground">
            <li>We review your box, usually within a few days.</li>
            <li>Approved boxes join the collection.</li>
            <li>Your rank grows with every verified visitor click.</li>
          </ol>
        </div>
      </aside>
    </div>
  );
}
