"use server";

import { revalidatePath } from "next/cache";
import { Resend } from "resend";
import { canManageEvent } from "@/lib/admin";
import { parsePortfolioKey } from "@/lib/allotments";
import { createClient } from "@/lib/supabase/server";
import type { ApplicationStatus, ConfirmAllotmentResult } from "@/types/database";

export type AllotmentResult =
  | { ok: true; emailSent: boolean; message: string }
  | { ok: false; error: string };

const ERRORS: Record<string, string> = {
  committee_not_found: "That committee was not found for this event.",
  application_not_found: "That application was not found for this event.",
  already_allotted: "This delegate has already been allotted a portfolio.",
  application_rejected: "This application was rejected. Change its status before allotting.",
  portfolio_unavailable: "That portfolio is no longer available. Refresh and pick another.",
  forbidden: "You do not have permission to allot portfolios for this event.",
};

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Atomically allots one portfolio to one delegate (see the `confirm_allotment`
 * Postgres function: row-locked, single transaction), then emails the
 * confirmation. The allotment stands even if the email fails; the result says
 * so and the admin can follow up manually.
 *
 * `portfolioId` is `<committeeId>:<portfolio name>` (see `portfolioKey`).
 */
export async function confirmAllotment(input: {
  applicationId: string;
  portfolioId: string;
  eventSlug: string;
}): Promise<AllotmentResult> {
  const target = parsePortfolioKey(input.portfolioId);
  if (!target) return { ok: false, error: "Select a portfolio first." };

  const supabase = await createClient();

  const { data: event } = await supabase
    .from("events")
    .select("id, name, slug")
    .eq("slug", input.eventSlug)
    .maybeSingle();
  if (!event) return { ok: false, error: "Event not found." };

  const access = await canManageEvent(supabase, event.id);
  if (!access.signedIn) return { ok: false, error: "Sign in to confirm allotments." };
  if (!access.allowed) return { ok: false, error: ERRORS.forbidden };

  const { data, error } = await supabase.rpc("confirm_allotment", {
    p_event_id: event.id,
    p_application_id: input.applicationId,
    p_committee_id: target.committeeId,
    p_portfolio_name: target.portfolioName,
  });
  if (error) {
    const known = Object.keys(ERRORS).find((k) => error.message.includes(k));
    return { ok: false, error: known ? ERRORS[known] : "The allotment could not be saved." };
  }

  const allotment = data as ConfirmAllotmentResult;

  // Background Guide: committee-specific first, else the event-wide guide.
  const { data: guides } = await supabase
    .from("resources")
    .select("title, file_url, committee_id")
    .eq("event_id", event.id)
    .eq("category", "background_guide")
    .eq("is_public", true)
    .order("sort_order", { ascending: true });
  const guide =
    guides?.find((g) => g.committee_id === allotment.committee_id) ??
    guides?.find((g) => g.committee_id === null) ??
    null;

  const emailSent = await sendAllotmentEmail({
    to: allotment.email,
    delegateName: allotment.full_name,
    eventName: event.name,
    committeeName: allotment.committee_name,
    portfolioName: allotment.portfolio_name,
    guide,
  });

  revalidatePath(`/admin/events/${event.slug}/allocations`);
  revalidatePath(`/events/${event.slug}`);
  revalidatePath(`/events/${event.slug}/committees/${allotment.committee_slug}`);

  return {
    ok: true,
    emailSent,
    message: emailSent
      ? `Allotted ${allotment.portfolio_name} (${allotment.committee_name}). Confirmation email sent.`
      : `Allotted ${allotment.portfolio_name} (${allotment.committee_name}), but the confirmation email could not be sent. Contact the delegate manually.`,
  };
}

async function sendAllotmentEmail(args: {
  to: string;
  delegateName: string;
  eventName: string;
  committeeName: string;
  portfolioName: string;
  guide: { title: string; file_url: string } | null;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;

  const from =
    process.env.RESEND_FROM_EMAIL ?? "Legacy MUN Society <onboarding@resend.dev>";
  const { delegateName, eventName, committeeName, portfolioName, guide } = args;

  const guideHtml = guide
    ? `<p style="margin:24px 0 0"><a href="${esc(guide.file_url)}" style="color:#1565B4">Download the Background Guide: ${esc(guide.title)}</a></p>`
    : `<p style="margin:24px 0 0;color:#475569">Your committee's Background Guide will be shared by the Secretariat shortly.</p>`;
  const guideText = guide
    ? `Background Guide (${guide.title}): ${guide.file_url}`
    : "Your committee's Background Guide will be shared by the Secretariat shortly.";

  const html = `<div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;color:#0F172A">
  <div style="height:2px;background:#689F38;margin-bottom:24px"></div>
  <h1 style="font-size:24px;color:#1565B4;margin:0 0 16px">Allotment confirmed</h1>
  <p>Dear ${esc(delegateName)},</p>
  <p>The Secretariat of ${esc(eventName)} is pleased to confirm your allotment.</p>
  <table style="border-collapse:collapse;margin:16px 0;width:100%">
    <tr><td style="padding:8px 12px;border:1px solid #E2E8F0;color:#475569">Committee</td><td style="padding:8px 12px;border:1px solid #E2E8F0"><strong>${esc(committeeName)}</strong></td></tr>
    <tr><td style="padding:8px 12px;border:1px solid #E2E8F0;color:#475569">Portfolio</td><td style="padding:8px 12px;border:1px solid #E2E8F0"><strong>${esc(portfolioName)}</strong></td></tr>
  </table>
  ${guideHtml}
  <p style="margin-top:32px;color:#475569">Legacy MUN Society</p>
</div>`;

  const text = `Allotment confirmed\n\nDear ${delegateName},\n\nThe Secretariat of ${eventName} is pleased to confirm your allotment.\n\nCommittee: ${committeeName}\nPortfolio: ${portfolioName}\n\n${guideText}\n\nLegacy MUN Society`;

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to: args.to,
      subject: `Your allotment: ${portfolioName}, ${committeeName}`,
      html,
      text,
    });
    return !error;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Triage: change an application's status (not to/from 'allotted')     */
/* ------------------------------------------------------------------ */

const TRIAGE_STATUSES: ApplicationStatus[] = [
  "pending",
  "shortlisted",
  "accepted",
  "waitlisted",
  "rejected",
];

export async function setApplicationStatus(input: {
  kind: "delegate" | "eb";
  id: string;
  status: ApplicationStatus;
  eventSlug: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!TRIAGE_STATUSES.includes(input.status)) {
    return { ok: false, error: "Invalid status." };
  }
  const supabase = await createClient();
  const { data: event } = await supabase
    .from("events")
    .select("id, slug")
    .eq("slug", input.eventSlug)
    .maybeSingle();
  if (!event) return { ok: false, error: "Event not found." };

  const access = await canManageEvent(supabase, event.id);
  if (!access.allowed) return { ok: false, error: "You do not have permission to do that." };

  // Allotted delegates are changed only through the allotment flow, so a
  // confirmed portfolio is never orphaned.
  const { data, error } =
    input.kind === "delegate"
      ? await supabase
          .from("delegate_applications")
          .update({ status: input.status })
          .eq("id", input.id)
          .eq("event_id", event.id)
          .neq("status", "allotted")
          .select("id")
      : await supabase
          .from("eb_applications")
          .update({ status: input.status })
          .eq("id", input.id)
          .eq("event_id", event.id)
          .select("id");
  if (error || !data || data.length === 0) {
    return { ok: false, error: "The status could not be updated." };
  }

  revalidatePath(`/admin/events/${event.slug}/allocations`);
  return { ok: true };
}
