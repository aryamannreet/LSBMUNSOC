import { Suspense } from "react";
import type { Metadata } from "next";
import { ApplicationFormView } from "@/components/events/apply/ApplicationFormView";

type Props = PageProps<"/events/[slug]/apply/[formSlug]">;

export const metadata: Metadata = { title: "Application" };

export default function ApplyPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <Apply params={params} />
    </Suspense>
  );
}

async function Apply({ params }: Pick<Props, "params">) {
  const { slug, formSlug } = await params;
  return <ApplicationFormView eventSlug={slug} formSlug={formSlug} />;
}
