"use client";

import { useActionState, useState } from "react";
import {
  submitDelegateApplication,
  type ApplicationState,
} from "@/app/actions/applications";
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

export interface CommitteeOption {
  id: string;
  name: string;
  /** Names of portfolios still open for preference. */
  portfolios: string[];
}

const initial: ApplicationState = { status: "idle", message: "" };
const ORDINALS = ["1st", "2nd", "3rd"];

export function DelegateForm({
  eventSlug,
  formId,
  extraFields,
  committees,
}: {
  eventSlug: string;
  formId: string;
  extraFields: FormField[];
  committees: CommitteeOption[];
}) {
  const [state, formAction, pending] = useActionState(submitDelegateApplication, initial);
  const [picks, setPicks] = useState<string[]>(["", "", ""]);
  const fe = state.fieldErrors ?? {};

  if (state.status === "success") {
    return <ApplicationSuccess title="Application received" message={state.message} />;
  }

  const steps: StepDef[] = [
    {
      title: "Applicant",
      blurb: "Tell us who you are and where you study.",
      content: (
        <>
          <div className="grid gap-6 md:grid-cols-2">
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
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            <label className="block text-sm font-medium md:col-span-1">
              Phone <span className="text-ink/50">(optional)</span>
              <input name="phone" type="tel" autoComplete="tel" className={inputClass} />
              <FieldError message={fe.phone} />
            </label>
            <label className="block text-sm font-medium md:col-span-1">
              School
              <input name="school" required autoComplete="organization" className={inputClass} />
              <FieldError message={fe.school} />
            </label>
            <label className="block text-sm font-medium md:col-span-1">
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
        </>
      ),
    },
    {
      title: "Experience",
      blurb: "Prior conference experience helps the Secretariat balance committees.",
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
            Conferences, awards, or roles <span className="text-ink/50">(optional)</span>
            <textarea name="experience_notes" rows={5} className={inputClass} />
            <FieldError message={fe.experience_notes} />
          </label>
        </>
      ),
    },
    {
      title: "Preferences",
      blurb:
        "Rank up to three committees. Optionally name a portfolio for each. Allotment is not guaranteed to match.",
      content: (
        <>
          {[0, 1, 2].map((i) => {
            const taken = picks.filter((p, j) => j !== i && p);
            const committee = committees.find((c) => c.id === picks[i]);
            return (
              <fieldset key={i} className="grid gap-6 border-t-hairline pt-6 md:grid-cols-2 first:border-0 first:pt-0">
                <label className="block text-sm font-medium">
                  {ORDINALS[i]} preference committee{i > 0 && <span className="text-ink/50"> (optional)</span>}
                  <select
                    name={`committee_${i + 1}`}
                    required={i === 0}
                    value={picks[i]}
                    onChange={(e) =>
                      setPicks((prev) => prev.map((p, j) => (j === i ? e.target.value : p)))
                    }
                    className={inputClass}
                  >
                    <option value="">{i === 0 ? "Select" : "None"}</option>
                    {committees
                      .filter((c) => !taken.includes(c.id))
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                  <FieldError message={fe[`committee_${i + 1}`]} />
                </label>
                <label className="block text-sm font-medium">
                  Portfolio <span className="text-ink/50">(optional)</span>
                  <select
                    key={picks[i]}
                    name={`portfolio_${i + 1}`}
                    defaultValue=""
                    disabled={!committee || committee.portfolios.length === 0}
                    className={`${inputClass} disabled:opacity-50`}
                  >
                    <option value="">No preference</option>
                    {committee?.portfolios.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>
              </fieldset>
            );
          })}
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
