"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { deleteMedia, type MediaFile } from "@/app/actions/media";
import { Btn } from "@/components/admin/studio/ui";

function fmtSize(n: number | null) {
  if (n === null) return "";
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

export function MediaLibrary({ initial }: { initial: MediaFile[] }) {
  const [files, setFiles] = useState(initial);
  const [busyPath, setBusyPath] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function remove(f: MediaFile) {
    if (!window.confirm(`Delete "${f.path}"? Any page using it will show a broken link. This cannot be undone.`)) return;
    setError(null);
    setBusyPath(f.path);
    const res = await deleteMedia(f.path);
    setBusyPath(null);
    if (!res.ok) return setError(res.error);
    setFiles((prev) => prev.filter((x) => x.path !== f.path));
  }

  if (files.length === 0) return <p className="text-sm text-ink/60">No uploaded files.</p>;

  return (
    <div>
      {error && (
        <p role="alert" className="mb-3 text-sm text-danger">
          {error}
        </p>
      )}
      <ul className="divide-y divide-[color:var(--theme-border)] border border-[color:var(--theme-border)] bg-card">
        {files.map((f) => (
          <li key={f.path} className="flex items-center gap-3 px-4 py-3">
            {f.type?.startsWith("image/") ? (
              // eslint-disable-next-line @next/next/no-img-element -- storage public URL
              <img src={f.url} alt="" className="h-12 w-12 shrink-0 border border-[color:var(--theme-border)] object-cover" />
            ) : (
              <span className="meta-mono flex h-12 w-12 shrink-0 items-center justify-center border border-[color:var(--theme-border)] text-ink/60">
                PDF
              </span>
            )}
            <div className="min-w-0 flex-1">
              <a href={f.url} target="_blank" rel="noreferrer" className="block truncate text-sm font-medium hover:text-primary">
                {f.path}
              </a>
              <p className="meta-mono text-ink/55">
                {[f.type, fmtSize(f.size), f.createdAt ? new Date(f.createdAt).toLocaleDateString("en-GB") : ""]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <Btn variant="danger" disabled={busyPath === f.path} onClick={() => void remove(f)}>
              <Trash2 size={13} aria-hidden="true" />
              {busyPath === f.path ? "Deleting" : "Delete"}
            </Btn>
          </li>
        ))}
      </ul>
    </div>
  );
}
