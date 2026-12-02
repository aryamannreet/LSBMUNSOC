import { Suspense } from "react";
import type { Metadata } from "next";
import { ApplicationFormView } from "@/components/events/apply/ApplicationFormView";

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
  return <ApplicationFormView eventSlug={slug} legacyKind="delegate" />;
}
