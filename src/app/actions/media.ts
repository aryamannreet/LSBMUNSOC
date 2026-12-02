"use server";

import { revalidatePath } from "next/cache";
import { getStaffContext } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "site-media";

export interface MediaFile {
  path: string;
  name: string;
  size: number | null;
  type: string | null;
  createdAt: string | null;
  url: string;
}

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Walks the bucket (folders are one level of path prefix each). */
export async function listMedia(supabase: Supabase): Promise<MediaFile[]> {
  const out: MediaFile[] = [];
  const queue: string[] = [""];
  while (queue.length > 0 && out.length < 1000) {
    const prefix = queue.shift() as string;
    const { data } = await supabase.storage
      .from(BUCKET)
      .list(prefix, { limit: 200, sortBy: { column: "created_at", order: "desc" } });
    for (const item of data ?? []) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id === null) {
        queue.push(path); // a folder
        continue;
      }
      const meta = item.metadata as { size?: number; mimetype?: string } | null;
      out.push({
        path,
        name: item.name,
        size: meta?.size ?? null,
        type: meta?.mimetype ?? null,
        createdAt: item.created_at ?? null,
        url: supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl,
      });
    }
  }
  return out.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

/** Permanently deletes one uploaded file. Content staff only (also enforced by storage RLS). */
export async function deleteMedia(path: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createClient();
  const ctx = await getStaffContext(supabase);
  if (!ctx) return { ok: false, error: "Sign in required." };
  if (!ctx.isSuperAdmin && !ctx.roles.some((r) => r.role === "event_editor")) {
    return { ok: false, error: "You do not have permission to do that." };
  }
  if (!path || path.includes("..") || path.startsWith("/")) return { ok: false, error: "Invalid file path." };

  const { data, error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) return { ok: false, error: error.message };
  // RLS can silently match zero objects.
  if (!data || data.length === 0) return { ok: false, error: "File not found or not allowed." };
  revalidatePath("/admin/media");
  return { ok: true };
}
