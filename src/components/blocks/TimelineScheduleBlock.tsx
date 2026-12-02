import { formatDate } from "@/lib/format";
import type { TimelineOrScheduleBlock } from "@/types/database";
import { TimelineTabs, type TimelineDay } from "./TimelineTabs";
import { BlockSection, EmptyState, itemGridClass } from "./shared";

type Item = TimelineOrScheduleBlock["props"]["items"][number];

const ISO = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/;

/**
 * Splits an item's `time` into a day bucket and a time-of-day label.
 *  - ISO timestamp   -> day = date part, time = HH:mm as written (no timezone shift)
 *  - "Day 1, 09:00"  -> day = "Day 1", time = "09:00"
 *  - anything else   -> single "Schedule" bucket, time shown as written
 */
function bucket(item: Item): { key: string; label: string; sublabel?: string; time: string } {
  const iso = ISO.exec(item.time);
  if (iso) return { key: iso[1], label: formatDate(iso[1]), time: iso[2] };

  const free = /^([^,]+),\s*(.+)$/.exec(item.time);
  if (free) return { key: free[1].trim(), label: free[1].trim(), time: free[2].trim() };

  return { key: "schedule", label: "Schedule", time: item.time };
}

function groupByDay(items: Item[]): TimelineDay[] {
  const days: TimelineDay[] = [];
  for (const item of items) {
    const b = bucket(item);
    let day = days.find((d) => d.key === b.key);
    if (!day) {
      day = { key: b.key, label: b.label, entries: [] };
      days.push(day);
    }
    day.entries.push({
      time: b.time,
      title: item.title,
      description: item.description,
      location: item.location,
    });
  }
  // Label dated tabs "Day N" with the date beneath; leave free-form labels as written.
  if (days.length > 1) {
    days.forEach((d, i) => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(d.key)) {
        d.sublabel = d.label;
        d.label = `Day ${i + 1}`;
      }
    });
  }
  return days;
}

export function TimelineScheduleBlock({ block }: { block: TimelineOrScheduleBlock }) {
  const p = block.props;
  const layout = block.style?.layout ?? "1-col";
  const days = groupByDay(p.items);
  // 1-col and 2-col-split read as a vertical timeline; wider layouts become cards.
  const gridClass = layout === "1-col" || layout === "2-col-split" ? null : itemGridClass(layout);

  return (
    <BlockSection layout={layout} style={block.style} heading={p.heading}>
      {days.length === 0 ? <EmptyState>Schedule to be announced</EmptyState> : <TimelineTabs days={days} gridClass={gridClass} />}
    </BlockSection>
  );
}
