import { Suspense } from "react";
import type { Metadata } from "next";
import { ApplicationFormView } from "@/components/events/apply/ApplicationFormView";

type Props = PageProps<"/events/[slug]/eb-apply">;

export const metadata: Metadata = { title: "Executive Board application" };

export default function EbApplyPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <EbApply params={params} />
    </Suspense>
  );
}

async function EbApply({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  return <ApplicationFormView eventSlug={slug} legacyKind="eb" />;
}
