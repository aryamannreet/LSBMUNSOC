import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ApplyShell, ClosedBanner } from "@/components/events/apply/ApplyShell";
import { DelegateForm, type CommitteeOption } from "@/components/events/apply/DelegateForm";
import { getEvent, getEventCommittees } from "@/lib/events";

type Props = PageProps<"/events/[slug]/register">;

export const metadata: Metadata = { title: "Delegate registration" };

export default function RegisterPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <Register params={params} />
    </Suspense>
  );
}

async function Register({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) notFound();

  const base = `/events/${event.slug}`;

  if (!event.enable_native_reg) {
    return (
      <ApplyShell
        eyebrow={event.name}
        title="Delegate registration"
        intro="Applications for delegates."
      >
        <ClosedBanner
          title="Registration is closed"
          message="This event is not accepting delegate applications right now. Check the event page for updates."
          backHref={base}
        />
      </ApplyShell>
    );
  }

  const committees = await getEventCommittees(event.id);
  const options: CommitteeOption[] = committees.map((c) => ({
    id: c.id,
    name: c.name,
    portfolios: (c.portfolios ?? [])
      .filter((p) => (p.status ?? "open") === "open")
      .map((p) => p.name),
  }));

  return (
    <ApplyShell
      eyebrow={event.name}
      title="Delegate registration"
      intro="Complete the three steps below. You will receive your committee and portfolio allotment by email once the Secretariat has reviewed applications."
    >
      <DelegateForm eventSlug={event.slug} committees={options} />
    </ApplyShell>
  );
}
