import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { MediaLibrary } from "@/components/admin/MediaLibrary";
import { Notice } from "@/components/admin/Notice";
import { PageHeader } from "@/components/admin/PageHeader";
import { listMedia } from "@/app/actions/media";
import { loadAdminNav } from "@/lib/admin-nav";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Media | Admin", robots: { index: false } };

export default function MediaPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <Media />
    </Suspense>
  );
}

async function Media() {
  const nav = await loadAdminNav();
  if (!nav) return <AdminLoginForm />;
  if (!nav.isStudio) {
    return <Notice title="Access restricted" message="The media library is for event editors and super admins." />;
  }
  const files = await listMedia(await createClient());
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 md:px-8 md:py-10">
      <PageHeader eyebrow="Workspace" title="Media" description="Files uploaded through the Studio. Deleting a file is permanent." />
      <MediaLibrary initial={files} />
    </main>
  );
}
