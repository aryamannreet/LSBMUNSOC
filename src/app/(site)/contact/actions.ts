"use server";

import { CAPTCHA_ERROR, verifyCaptcha } from "@/lib/captcha";
import { createClient } from "@/lib/supabase/server";

export interface InquiryState {
  status: "idle" | "success" | "error";
  message: string;
  fieldErrors?: Partial<Record<"name" | "email" | "message", string>>;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function field(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim() : "";
}

export async function submitInquiry(
  _prev: InquiryState,
  formData: FormData,
): Promise<InquiryState> {
  // Honeypot: bots fill hidden fields. Pretend success.
  if (field(formData, "website")) {
    return { status: "success", message: "Thank you. We will be in touch." };
  }

  if (!(await verifyCaptcha(formData))) return { status: "error", message: CAPTCHA_ERROR };

  const name = field(formData, "name");
  const email = field(formData, "email");
  const subject = field(formData, "subject");
  const message = field(formData, "message");

  const fieldErrors: NonNullable<InquiryState["fieldErrors"]> = {};
  if (name.length < 2 || name.length > 120) fieldErrors.name = "Enter your name.";
  if (!EMAIL_RE.test(email) || email.length > 254) fieldErrors.email = "Enter a valid email address.";
  if (message.length < 10 || message.length > 4000)
    fieldErrors.message = "Message must be between 10 and 4000 characters.";

  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("inquiries").insert({
    name,
    email,
    subject: subject ? subject.slice(0, 200) : null,
    message,
    status: "new",
  });

  if (error) {
    return {
      status: "error",
      message: "We could not send your message. Please try again in a moment.",
    };
  }

  return { status: "success", message: "Thank you. We will reply to the email you provided." };
}
