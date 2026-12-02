"use server";

import { CAPTCHA_ERROR, verifyCaptcha } from "@/lib/captcha";
import { createClient } from "@/lib/supabase/server";
import type { EbPosition } from "@/types/database";

export interface ApplicationState {
  status: "idle" | "success" | "error";
  message: string;
  fieldErrors?: Record<string, string>;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const POSITIONS: EbPosition[] = [
  "chair",
  "vice_chair",
  "rapporteur",
  "crisis_director",
  "judge",
  "press",
];
const LEVELS = ["None", "1-2 conferences", "3-5 conferences", "6+ conferences"];

function field(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

const GENERIC_ERROR =
  "We could not submit your application. Please try again in a moment.";

/* ------------------------------------------------------------------ */
/* Delegate application                                                */
/* ------------------------------------------------------------------ */

export async function submitDelegateApplication(
  _prev: ApplicationState,
  fd: FormData,
): Promise<ApplicationState> {
  // Honeypot: bots fill hidden fields. Pretend success.
  if (field(fd, "website")) {
    return { status: "success", message: "Application received." };
  }

  if (!(await verifyCaptcha(fd))) return { status: "error", message: CAPTCHA_ERROR };

  const fullName = field(fd, "full_name");
  const email = field(fd, "email");
  const phone = field(fd, "phone");
  const school = field(fd, "school");
  const grade = field(fd, "grade");
  const munLevel = field(fd, "mun_level");
  const mootLevel = field(fd, "moot_level");
  const notes = field(fd, "experience_notes");
  const committeePrefs = [1, 2, 3].map((n) => field(fd, `committee_${n}`));
  const portfolioPrefs = [1, 2, 3].map((n) => field(fd, `portfolio_${n}`));

  const errors: Record<string, string> = {};
  if (fullName.length < 2 || fullName.length > 120) errors.full_name = "Enter your full name.";
  if (!EMAIL_RE.test(email) || email.length > 254) errors.email = "Enter a valid email address.";
  if (phone.length > 30) errors.phone = "Phone number is too long.";
  if (school.length < 2 || school.length > 160) errors.school = "Enter your school.";
  if (!grade || grade.length > 20) errors.grade = "Select your grade.";
  if (!LEVELS.includes(munLevel)) errors.mun_level = "Select your MUN experience.";
  if (!LEVELS.includes(mootLevel)) errors.moot_level = "Select your Moot experience.";
  if (notes.length > 2000) errors.experience_notes = "Keep this under 2000 characters.";
  if (!committeePrefs[0]) errors.committee_1 = "Choose a first-preference committee.";

  const chosen = committeePrefs.filter(Boolean);
  if (new Set(chosen).size !== chosen.length) {
    errors.committee_1 = "Each preference must be a different committee.";
  }
  // No gaps: a 3rd choice without a 2nd is meaningless.
  if ((committeePrefs[2] && !committeePrefs[1]) || (committeePrefs[1] && !committeePrefs[0])) {
    errors.committee_2 = "Fill preferences in order.";
  }

  if (Object.keys(errors).length > 0) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: errors };
  }

  const supabase = await createClient();

  const { data: event } = await supabase
    .from("events")
    .select("id, enable_native_reg")
    .eq("slug", field(fd, "event_slug"))
    .neq("status", "draft")
    .maybeSingle();
  if (!event) return { status: "error", message: "This event could not be found." };
  if (!event.enable_native_reg) {
    return { status: "error", message: "Registration for this event is closed." };
  }

  // Committee ids come from the client: confirm each belongs to this event.
  const { data: committees } = await supabase
    .from("committee_portfolios")
    .select("id, name, portfolios")
    .eq("event_id", event.id);
  const byId = new Map((committees ?? []).map((c) => [c.id, c]));
  if (chosen.some((id) => !byId.has(id))) {
    return {
      status: "error",
      message: "One of the selected committees is not part of this event.",
      fieldErrors: { committee_1: "Choose committees from the list." },
    };
  }

  // Portfolio preferences are stored as "Committee: Portfolio", in choice order.
  const portfolio_preferences: string[] = [];
  committeePrefs.forEach((cid, i) => {
    const p = portfolioPrefs[i];
    const committee = cid ? byId.get(cid) : undefined;
    if (committee && p && p.length <= 120) portfolio_preferences.push(`${committee.name}: ${p}`);
  });

  const experience = [`MUN: ${munLevel}`, `Moot: ${mootLevel}`, notes && `\n${notes}`]
    .filter(Boolean)
    .join("\n");

  const { error } = await supabase.from("delegate_applications").insert({
    event_id: event.id,
    committee_id: chosen[0],
    committee_preferences: chosen,
    full_name: fullName,
    email,
    phone: phone || null,
    school,
    grade,
    portfolio_preferences,
    experience,
    status: "pending",
  });
  if (error) return { status: "error", message: GENERIC_ERROR };

  return {
    status: "success",
    message: "Your application has been received. The Secretariat will be in touch by email.",
  };
}

/* ------------------------------------------------------------------ */
/* Executive Board application                                         */
/* ------------------------------------------------------------------ */

export async function submitEbApplication(
  _prev: ApplicationState,
  fd: FormData,
): Promise<ApplicationState> {
  if (field(fd, "website")) {
    return { status: "success", message: "Application received." };
  }

  if (!(await verifyCaptcha(fd))) return { status: "error", message: CAPTCHA_ERROR };

  const fullName = field(fd, "full_name");
  const email = field(fd, "email");
  const grade = field(fd, "grade");
  const position = field(fd, "position") as EbPosition;
  const committeePref = field(fd, "committee_preference");
  const munLevel = field(fd, "mun_level");
  const mootLevel = field(fd, "moot_level");
  const notes = field(fd, "experience_notes");
  const motivation = field(fd, "motivation");

  const errors: Record<string, string> = {};
  if (fullName.length < 2 || fullName.length > 120) errors.full_name = "Enter your full name.";
  if (!EMAIL_RE.test(email) || email.length > 254) errors.email = "Enter a valid email address.";
  if (!grade || grade.length > 20) errors.grade = "Select your grade.";
  if (!POSITIONS.includes(position)) errors.position = "Select a position.";
  if (!LEVELS.includes(munLevel)) errors.mun_level = "Select your MUN experience.";
  if (!LEVELS.includes(mootLevel)) errors.moot_level = "Select your Moot experience.";
  if (notes.length > 2000) errors.experience_notes = "Keep this under 2000 characters.";
  if (motivation.length < 30 || motivation.length > 3000) {
    errors.motivation = "Tell us why you want this role (30 to 3000 characters).";
  }
  if (committeePref.length > 160) errors.committee_preference = "Selection is too long.";

  if (Object.keys(errors).length > 0) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: errors };
  }

  const supabase = await createClient();
  const { data: event } = await supabase
    .from("events")
    .select("id, enable_eb_apps")
    .eq("slug", field(fd, "event_slug"))
    .neq("status", "draft")
    .maybeSingle();
  if (!event) return { status: "error", message: "This event could not be found." };
  if (!event.enable_eb_apps) {
    return { status: "error", message: "Executive Board applications are closed." };
  }

  const experience = [`MUN: ${munLevel}`, `Moot: ${mootLevel}`, notes && `\n${notes}`]
    .filter(Boolean)
    .join("\n");

  const { error } = await supabase.from("eb_applications").insert({
    event_id: event.id,
    full_name: fullName,
    email,
    grade,
    position,
    committee_preference: committeePref || null,
    experience,
    motivation,
    status: "pending",
  });
  if (error) return { status: "error", message: GENERIC_ERROR };

  return {
    status: "success",
    message: "Your application has been received. The Secretariat will be in touch by email.",
  };
}
