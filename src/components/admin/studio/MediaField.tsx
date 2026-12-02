"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Btn, inputCls } from "./ui";

const BUCKET = "site-media";
const MAX_BYTES = 10 * 1024 * 1024;
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

interface Props {
  value: string;
  onChange: (url: string) => void;
  accept: "image" | "any";
  /** Storage folder, e.g. an event slug or "society". */
  folder: string;
}

/** URL input plus an upload button that stores the file in Supabase Storage (RLS: staff only). */
export function MediaField({ value, onChange, accept, folder }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const allowed = accept === "image" ? IMAGE_TYPES : [...IMAGE_TYPES, "application/pdf"];

  async function upload(file: File) {
    setError(null);
    if (!allowed.includes(file.type)) {
      setError(accept === "image" ? "Use a PNG, JPEG, WebP or GIF image." : "Use an image or a PDF.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("File is larger than 10 MB.");
      return;
    }
    setBusy(true);
    const supabase = createClient();
    const safeName = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+|-+$/g, "") || "file";
    const path = `${folder}/${Date.now()}-${safeName}`;
    const { error: upErr } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, { contentType: file.type, upsert: false });
    setBusy(false);
    if (upErr) {
      setError(upErr.message);
      return;
    }
    onChange(supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
  }

  return (
    <div>
      <div className="flex gap-2">
        <input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://"
          className={inputCls}
        />
        <Btn disabled={busy} onClick={() => inputRef.current?.click()}>
          <Upload size={13} aria-hidden="true" />
          {busy ? "Uploading" : "Upload"}
        </Btn>
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          tabIndex={-1}
          accept={accept === "image" ? IMAGE_TYPES.join(",") : [...IMAGE_TYPES, "application/pdf"].join(",")}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void upload(file);
          }}
        />
      </div>
      {accept === "image" && value && (
        // eslint-disable-next-line @next/next/no-img-element -- arbitrary editor-supplied host
        <img src={value} alt="" className="mt-2 h-16 border border-[color:var(--theme-border)] object-cover" />
      )}
      {error && (
        <p role="alert" className="mt-1 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
