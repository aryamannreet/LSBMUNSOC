"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (signInError) {
      setError(signInError.message);
      return;
    }

    router.refresh();
  }

  return (
    <main className="flex min-h-[75vh] items-center justify-center px-4 py-12">
      <div className="surface-card w-full max-w-md p-6 md:p-8">
        <p className="meta-mono text-ink/60">Legacy MUN Society // Staff Access</p>
        <h1 className="mt-2 font-serif text-3xl font-normal text-primary">Sign in to Admin</h1>
        <p className="mt-2 text-sm text-ink/70">
          Enter your staff credentials to open the Studio and live committee consoles.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="meta-mono block text-ink/70">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="meta-mono block text-ink/70">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
            />
          </div>

          {error && (
            <p className="border border-danger bg-canvas px-3 py-2 text-xs text-danger" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary px-4 py-2.5 font-mono text-xs font-medium uppercase tracking-[0.12em] text-on-primary transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </main>
  );
}