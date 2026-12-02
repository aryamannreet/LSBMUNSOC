import { ImageResponse } from "next/og";
import { createPublicClient } from "@/lib/supabase/public";
import type { CommitteePortfolio, Event } from "@/types/database";

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png";

const HEX = /^#[0-9a-fA-F]{6}$/;
const color = (value: string | undefined, fallback: string) =>
  value && HEX.test(value) ? value : fallback;

export async function loadPublicEvent(slug: string): Promise<Event | null> {
  const { data } = await createPublicClient()
    .from("events")
    .select("*")
    .eq("slug", slug)
    .neq("status", "draft")
    .maybeSingle();
  return (data as Event | null) ?? null;
}

export async function loadPublicCommittee(
  eventId: string,
  slug: string,
): Promise<CommitteePortfolio | null> {
  const { data } = await createPublicClient()
    .from("committee_portfolios")
    .select("*")
    .eq("event_id", eventId)
    .eq("slug", slug)
    .maybeSingle();
  return (data as CommitteePortfolio | null) ?? null;
}

interface OgCardProps {
  eyebrow: string;
  title: string;
  subtitle?: string | null;
  footer?: string | null;
  theme?: Partial<Event["theme"]>;
}

/** Editorial card: canvas background, hairline frame, royal-blue serif headline, 2px accent rule. */
export function renderOgCard({ eyebrow, title, subtitle, footer, theme }: OgCardProps) {
  const primary = color(theme?.primary_color, "#1565B4");
  const accent = color(theme?.accent_color, "#689F38");
  const bg = color(theme?.bg_color, "#F9F8F6");
  const ink = color(theme?.text_color, "#0F172A");
  const titleSize = title.length > 60 ? 64 : title.length > 32 ? 80 : 96;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: bg,
          padding: 48,
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            border: "1px solid #E2E8F0",
            background: "#FFFFFF",
            padding: 56,
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 22,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: ink,
              opacity: 0.6,
            }}
          >
            {eyebrow}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                fontSize: titleSize,
                fontWeight: 700,
                lineHeight: 1.05,
                letterSpacing: -2,
                color: primary,
                fontFamily: "Georgia, serif",
              }}
            >
              {title}
            </div>
            <div style={{ display: "flex", width: 96, height: 2, background: accent, marginTop: 28 }} />
            {subtitle ? (
              <div style={{ display: "flex", fontSize: 30, lineHeight: 1.35, color: ink, opacity: 0.8, marginTop: 28 }}>
                {subtitle.length > 140 ? `${subtitle.slice(0, 137)}...` : subtitle}
              </div>
            ) : null}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: ink }}>
            <span style={{ display: "flex", color: primary, fontWeight: 700 }}>Legacy MUN Society</span>
            <span style={{ display: "flex", opacity: 0.6 }}>{footer ?? ""}</span>
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE },
  );
}
