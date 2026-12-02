"use client";

import { useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Captcha } from "@/components/Captcha";
import { EditorialButton } from "@/components/motion/EditorialMotion";
import type { FormField } from "@/types/database";

const EASE = [0.16, 1, 0.3, 1] as const;

export const inputClass =
  "mt-2 w-full border border-hairline bg-white px-4 py-3 text-sm text-ink outline-none transition-colors duration-200 placeholder:text-ink/40 focus:border-primary";

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <span className="mt-1 block text-xs text-red-700">{message}</span>;
}

export interface StepDef {
  title: string;
  blurb: string;
  content: ReactNode;
}

interface FormStepsProps {
  action: (payload: FormData) => void;
  steps: StepDef[];
  pending: boolean;
  error?: string;
  submitLabel: string;
  eventSlug: string;
  formId: string;
}

/**
 * Multi-step editorial form. Every step stays mounted (inactive ones are
 * `hidden`) so a single native <form> submits all fields; "Continue" validates
 * only the visible step through the browser's constraint API.
 */
export function FormSteps({ action, steps, pending, error, submitLabel, eventSlug, formId }: FormStepsProps) {
  const [step, setStep] = useState(0);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const reduce = useReducedMotion() ?? false;
  const last = step === steps.length - 1;

  function goNext() {
    const fields = panelRefs.current[step]?.querySelectorAll<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >("input, select, textarea");
    for (const el of fields ?? []) {
      if (!el.checkValidity()) {
        el.reportValidity();
        return;
      }
    }
    setStep((s) => Math.min(s + 1, steps.length - 1));
  }

  return (
    <form action={action} className="surface-card p-6 md:p-10" noValidate={false}>
      <input type="hidden" name="event_slug" value={eventSlug} />
      <input type="hidden" name="form_id" value={formId} />
      {/* Honeypot */}
      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <ol className="mb-8 grid gap-4" style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }}>
        {steps.map((s, i) => (
          <li key={s.title} aria-current={i === step ? "step" : undefined}>
            <div
              className="mb-3 h-0.5"
              style={{
                backgroundColor:
                  i <= step ? "var(--theme-accent, #689F38)" : "var(--theme-border, #E2E8F0)",
              }}
            />
            <span className="meta-mono block text-ink/60">Step {i + 1}</span>
            <span className={`block text-sm ${i === step ? "font-semibold text-primary" : "text-ink/60"}`}>
              {s.title}
            </span>
          </li>
        ))}
      </ol>

      {steps.map((s, i) => (
        <motion.div
          key={s.title}
          ref={(el) => {
            panelRefs.current[i] = el;
          }}
          hidden={i !== step}
          initial={false}
          animate={i === step ? { opacity: 1, y: 0 } : { opacity: 0, y: reduce ? 0 : 12 }}
          transition={{ duration: reduce ? 0.01 : 0.5, ease: EASE }}
        >
          <h2 className="font-serif text-2xl font-normal text-primary md:text-3xl">{s.title}</h2>
          <p className="mt-2 max-w-xl text-sm text-ink/70">{s.blurb}</p>
          <div className="mt-8 space-y-6">{s.content}</div>
        </motion.div>
      ))}

      {/* Mounted on the last step only, so the token is fresh at submit time. */}
      {last && (
        <div className="mt-8">
          <Captcha resetSignal={pending} />
        </div>
      )}

      <p aria-live="polite" className="mt-6 min-h-5 text-sm text-red-700">
        {error}
      </p>

      <div className="mt-6 flex items-center justify-between gap-4 border-t-hairline pt-6">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(s - 1, 0))}
          disabled={step === 0 || pending}
          className="text-sm font-medium text-ink/70 transition-colors duration-200 hover:text-primary disabled:invisible"
        >
          Back
        </button>
        {last ? (
          <EditorialButton
            type="submit"
            disabled={pending}
            className="border border-primary bg-primary px-6 py-3 text-sm font-semibold text-white transition-opacity duration-200 hover:opacity-90 disabled:opacity-60"
          >
            {pending ? "Submitting..." : submitLabel}
          </EditorialButton>
        ) : (
          <EditorialButton
            type="button"
            onClick={goNext}
            className="border border-primary bg-primary px-6 py-3 text-sm font-semibold text-white transition-opacity duration-200 hover:opacity-90"
          >
            Continue
          </EditorialButton>
        )}
      </div>
    </form>
  );
}

export function ApplicationSuccess({ title, message }: { title: string; message: string }) {
  return (
    <div role="status" className="surface-card p-8 md:p-10">
      <div className="accent-rule mb-5" />
      <h2 className="font-serif text-2xl font-normal text-primary">{title}</h2>
      <p className="mt-2 text-sm text-ink/75">{message}</p>
    </div>
  );
}

export const EXPERIENCE_LEVELS = ["None", "1-2 conferences", "3-5 conferences", "6+ conferences"];
export const GRADES = ["8", "9", "10", "11", "12"];

/** The final "More questions" step built from an admin-defined form; null when there are none. */
export function extraStep(fields: FormField[], fe: Record<string, string>): StepDef | null {
  if (fields.length === 0) return null;
  return {
    title: "More questions",
    blurb: "A few extra questions from the Secretariat.",
    content: (
      <>
        {fields.map((f) => {
          const name = `extra_${f.id}`;
          return (
            <label key={f.id} className="block text-sm font-medium">
              {f.label}
              {!f.required && <span className="text-ink/50"> (optional)</span>}
              {f.type === "textarea" ? (
                <textarea name={name} required={f.required} rows={5} maxLength={3000} className={inputClass} />
              ) : f.type === "select" ? (
                <select name={name} required={f.required} defaultValue="" className={inputClass}>
                  <option value="">{f.required ? "Select" : "No answer"}</option>
                  {(f.options ?? []).map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              ) : (
                <input name={name} required={f.required} maxLength={500} className={inputClass} />
              )}
              <FieldError message={fe[name]} />
            </label>
          );
        })}
      </>
    ),
  };
}
