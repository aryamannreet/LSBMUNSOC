"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { createApplication } from "@/app/actions/allotments";

const POSITIONS = ["chair", "vice_chair", "rapporteur", "crisis_director", "judge", "press"];
const input =
  "w-full border border-hairline bg-canvas px-2.5 py-2 text-sm text-ink outline-none focus:border-primary";

/** Lets staff add an application by hand (paper form, walk-in, email). */
export function AddApplication({ kind, eventSlug }: { kind: "delegate" | "eb"; eventSlug: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setError("");
    start(async () => {
      const res = await createApplication({
        kind,
        eventSlug,
        full_name: f.full_name ?? "",
        email: f.email ?? "",
        school: f.school,
        grade: f.grade,
        experience: f.experience,
        position: f.position,
        committee_preference: f.committee_preference,
        motivation: f.motivation,
      });
      if (!res.ok) return setError(res.error ?? "Could not add.");
      form.reset();
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <div className="mb-4">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 border border-hairline bg-card px-3 py-2 text-sm font-semibold text-ink transition-colors hover:border-primary hover:text-primary"
      >
        <Plus size={14} aria-hidden="true" />
        Add {kind === "eb" ? "EB" : "delegate"} application
      </button>
      {open && (
        <form onSubmit={submit} className="surface-card mt-3 grid gap-3 p-4 sm:grid-cols-2">
          <input name="full_name" required placeholder="Full name" aria-label="Full name" className={input} />
          <input name="email" required type="email" placeholder="Email" aria-label="Email" className={input} />
          {kind === "delegate" && (
            <input name="school" placeholder="School" aria-label="School" className={input} />
          )}
          <input name="grade" placeholder="Grade" aria-label="Grade" className={input} />
          {kind === "eb" && (
            <>
              <select name="position" aria-label="Position" className={input} defaultValue="chair">
                {POSITIONS.map((p) => (
                  <option key={p} value={p}>
                    {p.replace("_", " ")}
                  </option>
                ))}
              </select>
              <input name="committee_preference" placeholder="Committee preference" aria-label="Committee preference" className={input} />
              <textarea name="motivation" rows={2} placeholder="Motivation" aria-label="Motivation" className={`${input} sm:col-span-2`} />
            </>
          )}
          <textarea name="experience" rows={2} placeholder="Experience" aria-label="Experience" className={`${input} sm:col-span-2`} />
          <div className="flex items-center gap-3 sm:col-span-2">
            <button
              type="submit"
              disabled={pending}
              className="border border-primary bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {pending ? "Adding..." : "Add application"}
            </button>
            {error && (
              <p role="alert" className="text-xs text-danger">
                {error}
              </p>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
