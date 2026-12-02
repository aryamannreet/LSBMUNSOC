"use client";

import dynamic from "next/dynamic";
import type { StudioData } from "@/lib/studio";

/** The editor is heavy and admin-only, so it loads on demand and never server-renders. */
const StudioWorkspace = dynamic(() => import("./StudioWorkspace"), {
  ssr: false,
  loading: () => (
    <div className="meta-mono grid min-h-dvh place-items-center text-ink/60" aria-busy="true">
      Loading studio
    </div>
  ),
});

export function StudioLoader({ data }: { data: StudioData }) {
  return <StudioWorkspace data={data} />;
}
