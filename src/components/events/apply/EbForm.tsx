"use client";

import { useActionState } from "react";
import { submitEbApplication, type ApplicationState } from "@/app/actions/applications";
import {
  ApplicationSuccess,
  EXPERIENCE_LEVELS,
  FieldError,
  FormSteps,
  GRADES,
  inputClass,
  extraStep,
  type StepDef,
} from "./FormSteps";
import type { FormField } from "@/types/database";

const initial: ApplicationState = { status: "idle", message: "" };

const POSITIONS: { value: string; label: string }[] = [
  { value: "chair", label: "Chair" },
  { value: "vice_chair", label: "Vice-Chair" },
  { value: "rapporteur", label: "Rapporteur" },
  { value: "crisis_director", label: "Crisis Director" },
  { value: "judge", label: "Judge (Moot Court)" },
  { value: "press", label: "Press / IPC" },
];

export function EbForm({
  eventSlug,
  formId,
  extraFields,
  committeeNames,
}: {
  eventSlug: string;
  formId: string;
  extraFields: FormField[];
  committeeNames: string[];
}) {
  const [state, formAction, pending] = useActionState(submitEbApplication, initial);
  const fe = state.fieldErrors ?? {};

  if (state.status === "success") {
    return <ApplicationSuccess title="Application received" message={state.message} />;
  }

  const steps: StepDef[] = [
    {
      title: "Applicant",
      blurb: "Tell us who you are.",
      content: (
        <div className="grid gap-6 md:grid-cols-3">
          <label className="block text-sm font-medium">
            Full name
            <input name="full_name" required autoComplete="name" className={inputClass} />
            <FieldError message={fe.full_name} />
          </label>
          <label className="block text-sm font-medium">
            Email
            <input name="email" type="email" required autoComplete="email" className={inputClass} />
            <FieldError message={fe.email} />
          </label>
          <label className="block text-sm font-medium">
            Grade
            <select name="grade" required defaultValue="" className={inputClass}>
              <option value="" disabled>
                Select
              </option>
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  Grade {g}
                </option>
              ))}
            </select>
            <FieldError message={fe.grade} />
          </label>
        </div>
      ),
    },
    {
      title: "Experience",
      blurb: "Chairing and delegating history, in your own words.",
      content: (
        <>
          <div className="grid gap-6 md:grid-cols-2">
            <label className="block text-sm font-medium">
              MUN experience
              <select name="mun_level" required defaultValue="" className={inputClass}>
                <option value="" disabled>
                  Select
                </option>
                {EXPERIENCE_LEVELS.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
              <FieldError message={fe.mun_level} />
            </label>
            <label className="block text-sm font-medium">
              Moot Court experience
              <select name="moot_level" required defaultValue="" className={inputClass}>
                <option value="" disabled>
                  Select
                </option>
                {EXPERIENCE_LEVELS.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
              <FieldError message={fe.moot_level} />
            </label>
          </div>
          <label className="block text-sm font-medium">
            Conferences, awards, or chairing roles <span className="text-ink/50">(optional)</span>
            <textarea name="experience_notes" rows={5} className={inputClass} />
            <FieldError message={fe.experience_notes} />
          </label>
        </>
      ),
    },
    {
      title: "Role",
      blurb: "Choose the position you are applying for and tell us why.",
      content: (
        <>
          <div className="grid gap-6 md:grid-cols-2">
            <label className="block text-sm font-medium">
              Position
              <select name="position" required defaultValue="" className={inputClass}>
                <option value="" disabled>
                  Select
                </option>
                {POSITIONS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
              <FieldError message={fe.position} />
            </label>
            <label className="block text-sm font-medium">
              Committee preference <span className="text-ink/50">(optional)</span>
              <select name="committee_preference" defaultValue="" className={inputClass}>
                <option value="">No preference</option>
                {committeeNames.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              <FieldError message={fe.committee_preference} />
            </label>
          </div>
          <label className="block text-sm font-medium">
            Why do you want this role?
            <textarea name="motivation" required minLength={30} maxLength={3000} rows={7} className={inputClass} />
            <FieldError message={fe.motivation} />
          </label>
        </>
      ),
    },
  ];
  const more = extraStep(extraFields, fe);
  if (more) steps.push(more);

  return (
    <FormSteps
      action={formAction}
      steps={steps}
      pending={pending}
      error={state.status === "error" ? state.message : undefined}
      submitLabel="Submit application"
      eventSlug={eventSlug}
      formId={formId}
    />
  );
}
