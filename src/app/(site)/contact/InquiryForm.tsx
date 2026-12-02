"use client";

import { useActionState } from "react";
import { Captcha } from "@/components/Captcha";
import { EditorialButton } from "@/components/motion/EditorialMotion";
import { submitInquiry, type InquiryState } from "./actions";

const initialState: InquiryState = { status: "idle", message: "" };

const inputClass =
  "mt-2 w-full rounded-sm border border-[#255A91] bg-[#072240] px-4 py-3 text-sm text-[#EEF5FC] outline-none transition-colors duration-200 placeholder:text-[#9CC5F0]/70 focus:border-[#88C64B]";

export function InquiryForm() {
  const [state, formAction, pending] = useActionState(submitInquiry, initialState);

  if (state.status === "success") {
    return (
      <div role="status" className="border border-[#255A91] bg-[#072240] p-8">
        <div className="mb-5 h-0.5 w-16 bg-[#88C64B]" />
        <h3 className="font-serif text-2xl font-normal text-[#EEF5FC]">Message received</h3>
        <p className="mt-2 text-sm text-[#C6DEF5]">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-6 border border-[#255A91] bg-[#072240] p-6 text-[#EEF5FC] md:p-8" noValidate>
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
            <span className="mt-1 block text-xs text-[#FFB4A8]">{state.fieldErrors.name}</span>
          )}
        </label>
        <label className="block text-sm font-medium">
          Email
          <input name="email" type="email" required autoComplete="email" className={inputClass} />
          {state.fieldErrors?.email && (
            <span className="mt-1 block text-xs text-[#FFB4A8]">{state.fieldErrors.email}</span>
          )}
        </label>
      </div>
      <label className="block text-sm font-medium">
        Subject <span className="text-[#9CC5F0]">(optional)</span>
        <input name="subject" type="text" className={inputClass} />
      </label>
      <label className="block text-sm font-medium">
        Message
        <textarea name="message" required rows={6} className={inputClass} />
        {state.fieldErrors?.message && (
          <span className="mt-1 block text-xs text-[#FFB4A8]">{state.fieldErrors.message}</span>
        )}
      </label>

      <Captcha resetSignal={pending} theme="dark" />

      <p aria-live="polite" className="min-h-5 text-sm text-[#FFB4A8]">
        {state.status === "error" ? state.message : ""}
      </p>

      <EditorialButton
        type="submit"
        disabled={pending}
        className="rounded-sm bg-[#EEF5FC] px-6 py-3 text-sm font-semibold text-[#092C52] transition-colors duration-200 hover:bg-[#D5E7FA] disabled:opacity-60"
      >
        {pending ? "Sending..." : "Send inquiry"}
      </EditorialButton>
    </form>
  );
}
