import { renderMarkdown } from "@/components/blocks/Markdown";
import { safeHref } from "@/components/blocks/shared";
import { getEventCommittees } from "@/lib/events";
import { createClient } from "@/lib/supabase/server";
import type { PressArticle } from "@/types/database";

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

interface Props {
  eventId: string;
  /** Set on a committee sub-page to show only that committee's coverage. */
  committeeId?: string | null;
  heading?: string;
}

/** Published International Press Corps coverage. Public reads are RLS-gated to `published`. */
export async function PressFeed({ eventId, committeeId = null, heading = "Press" }: Props) {
  const supabase = await createClient();
  let query = supabase
    .from("press_articles")
    .select("id, committee_id, slug, title, excerpt, body, author_name, cover_image_url, kind, published_at, created_at")
    .eq("event_id", eventId)
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(12);
  if (committeeId) query = query.eq("committee_id", committeeId);

  const [{ data }, committees] = await Promise.all([query, getEventCommittees(eventId)]);
  const articles = (data ?? []) as Pick<
    PressArticle,
    "id" | "committee_id" | "slug" | "title" | "excerpt" | "body" | "author_name" | "cover_image_url" | "kind" | "published_at" | "created_at"
  >[];
  if (articles.length === 0) return null;
  const committeeName = new Map(committees.map((c) => [c.id, c.abbreviation ?? c.name]));

  return (
    <section aria-labelledby="press-feed-heading" className="py-12 md:py-16">
      <div className="mx-auto w-full max-w-7xl px-5 md:px-8">
        <h2 id="press-feed-heading" className="font-serif text-3xl font-normal text-primary md:text-4xl">
          {heading}
        </h2>
        <div className="accent-rule mt-4 w-12" />

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => {
            const cover = safeHref(a.cover_image_url);
            const when = a.published_at ?? a.created_at;
            const tag = a.committee_id ? committeeName.get(a.committee_id) : null;
            return (
              <article key={a.id} className="surface-card flex flex-col">
                {cover && (
                  <div className="border-b-hairline">
                    {/* eslint-disable-next-line @next/next/no-img-element -- press-supplied remote URL */}
                    <img
                      src={cover}
                      alt={a.kind === "caricature" ? `Caricature: ${a.title}` : ""}
                      loading="lazy"
                      className="aspect-4/3 w-full object-cover"
                    />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-5">
                  <p className="meta-mono text-ink/60">
                    {a.kind === "caricature" ? "Caricature" : "Article"}
                    {tag ? ` · ${tag}` : ""} · {dateFmt.format(new Date(when))}
                  </p>
                  <h3 className="mt-2 font-serif text-xl font-normal text-ink">{a.title}</h3>
                  {a.excerpt && <p className="mt-2 text-sm leading-relaxed text-ink/75">{a.excerpt}</p>}
                  <p className="meta-mono mt-3 text-ink/60">By {a.author_name}</p>
                  {a.body.trim() && (
                    <details className="mt-4 text-sm leading-relaxed text-ink/80">
                      <summary className="meta-mono cursor-pointer text-primary">
                        {a.kind === "caricature" ? "Caption" : "Read"}
                      </summary>
                      <div className="mt-3 space-y-3">{renderMarkdown(a.body)}</div>
                    </details>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
