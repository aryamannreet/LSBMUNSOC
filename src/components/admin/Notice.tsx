import type { CommitteeAccess } from "@/lib/admin";

export function Notice({ title, message }: { title: string; message: string }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-20">
      <div role="status" className="surface-card p-8">
        <h1 className="font-serif text-2xl font-normal text-primary">{title}</h1>
        <p className="mt-2 text-sm text-ink/75">{message}</p>
      </div>
    </main>
  );
}

/** Notice for any non-ok access result, or null when allowed. */
export function accessNotice(access: CommitteeAccess, what: string) {
  switch (access.status) {
    case "signed_out":
      return <Notice title="Sign in required" message={`Sign in to open the ${what}.`} />;
    case "not_found":
      return <Notice title="Committee not found" message="This committee does not exist." />;
    case "forbidden":
      return <Notice title="Access restricted" message={`Your account is not assigned to run this committee's ${what}.`} />;
    default:
      return null;
  }
}
