"use client";

import { useActionState } from "react";
import { Captcha } from "@/components/Captcha";
import { EditorialButton } from "@/components/motion/EditorialMotion";
import { submitInquiry, type InquiryState } from "./actions";

const initialState: InquiryState = { status: "idle", message: "" };

const inputClass =
  "mt-2 w-full border border-[#E2E8F0] bg-white px-4 py-3 text-sm text-ink outline-none transition-colors duration-200 placeholder:text-ink/40 focus:border-primary";

export function InquiryForm() {
  const [state, formAction, pending] = useActionState(submitInquiry, initialState);

  if (state.status === "success") {
    return (
      <div role="status" className="surface-card p-8">
        <div className="accent-rule mb-5" />
        <h3 className="font-serif text-2xl font-bold text-primary">Message received</h3>
        <p className="mt-2 text-sm text-ink/75">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="surface-card space-y-6 p-6 md:p-8" noValidate>
      {/* Honeypot */}
      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <label className="block text-sm font-medium">
          Name
          <input name="name" type="text" required autoComplete="name" className={inputClass} />
          {state.fieldErrors?.name && (
            <span className="mt-1 block text-xs text-red-700">{state.fieldErrors.name}</span>
          )}
        </label>
        <label className="block text-sm font-medium">
          Email
          <input name="email" type="email" required autoComplete="email" className={inputClass} />
          {state.fieldErrors?.email && (
            <span className="mt-1 block text-xs text-red-700">{state.fieldErrors.email}</span>
          )}
        </label>
      </div>
      <label className="block text-sm font-medium">
        Subject <span className="text-ink/50">(optional)</span>
        <input name="subject" type="text" className={inputClass} />
      </label>
      <label className="block text-sm font-medium">
        Message
        <textarea name="message" required rows={6} className={inputClass} />
        {state.fieldErrors?.message && (
          <span className="mt-1 block text-xs text-red-700">{state.fieldErrors.message}</span>
        )}
      </label>

      <Captcha resetSignal={pending} />

      <p aria-live="polite" className="min-h-5 text-sm text-red-700">
        {state.status === "error" ? state.message : ""}
      </p>

      <EditorialButton
        type="submit"
        disabled={pending}
        className="border border-primary bg-primary px-6 py-3 text-sm font-semibold text-white transition-opacity duration-200 hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Sending..." : "Send inquiry"}
      </EditorialButton>
    </form>
  );
}
