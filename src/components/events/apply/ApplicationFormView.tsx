import { notFound } from "next/navigation";
import { ApplyShell, ClosedBanner } from "@/components/events/apply/ApplyShell";
import { DelegateForm, type CommitteeOption } from "@/components/events/apply/DelegateForm";
import { EbForm } from "@/components/events/apply/EbForm";
import { getEvent, getEventCommittees } from "@/lib/events";
import { getEventForms, LEGACY_FORM_SLUG } from "@/lib/forms";
import type { ApplicationFormKind } from "@/types/database";

const DEFAULT_INTRO: Record<ApplicationFormKind, string> = {
  delegate:
    "Complete the steps below. You will receive your committee and portfolio allotment by email once the Secretariat has reviewed applications.",
  eb: "Complete the steps below. The Secretariat will review applications and respond by email.",
};

const CLOSED_COPY: Record<ApplicationFormKind, { title: string; message: string }> = {
  delegate: {
    title: "Registration is closed",
    message: "This event is not accepting delegate applications right now. Check the event page for updates.",
  },
  eb: {
    title: "Applications are closed",
    message: "This event is not accepting Executive Board applications right now. Check the event page for updates.",
  },
};

/**
 * Renders one admin-managed application form. `formSlug` picks a form by slug;
 * `legacyKind` serves the old /register and /eb-apply URLs, using the kind's
 * default form, else its first open form.
 */
export async function ApplicationFormView({
  eventSlug,
  formSlug,
  legacyKind,
}: {
  eventSlug: string;
  formSlug?: string;
  legacyKind?: ApplicationFormKind;
}) {
  const event = await getEvent(eventSlug);
  if (!event) notFound();
  const forms = await getEventForms(event.id);

  let form = formSlug ? forms.find((f) => f.slug === formSlug) : undefined;
  if (legacyKind) {
    const ofKind = forms.filter((f) => f.kind === legacyKind);
    form =
      ofKind.find((f) => f.slug === LEGACY_FORM_SLUG[legacyKind] && f.is_open) ??
      ofKind.find((f) => f.is_open) ??
      ofKind[0];
  }

  const kind: ApplicationFormKind = form?.kind ?? legacyKind ?? "delegate";
  const title =
    form?.title ?? (kind === "eb" ? "Executive Board application" : "Delegate registration");
  const base = `/events/${event.slug}`;

  if (!form && !legacyKind) notFound();

  if (!form || !form.is_open) {
    const copy = CLOSED_COPY[kind];
    return (
      <ApplyShell eyebrow={event.name} title={title} intro={form?.intro || DEFAULT_INTRO[kind]}>
        <ClosedBanner title={copy.title} message={copy.message} backHref={base} />
      </ApplyShell>
    );
  }

  const committees = await getEventCommittees(event.id);
  const intro = form.intro || DEFAULT_INTRO[kind];

  if (form.kind === "eb") {
    return (
      <ApplyShell eyebrow={event.name} title={title} intro={intro}>
        <EbForm
          eventSlug={event.slug}
          formId={form.id}
          extraFields={form.fields}
          committeeNames={committees.map((c) => c.name)}
        />
      </ApplyShell>
    );
  }

  const options: CommitteeOption[] = committees.map((c) => ({
    id: c.id,
    name: c.name,
    portfolios: (c.portfolios ?? []).filter((p) => (p.status ?? "open") === "open").map((p) => p.name),
  }));
  return (
    <ApplyShell eyebrow={event.name} title={title} intro={intro}>
      <DelegateForm eventSlug={event.slug} formId={form.id} extraFields={form.fields} committees={options} />
    </ApplyShell>
  );
}
