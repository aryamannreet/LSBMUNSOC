"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleSignOut() {
    setPending(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={pending}
      className="meta-mono inline-flex items-center gap-1.5 border border-[color:var(--theme-border)] bg-card px-3 py-1.5 text-ink/80 transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
    >
      <LogOut size={13} aria-hidden="true" />
      {pending ? "Signing out..." : "Sign out"}
    </button>
  );
}
