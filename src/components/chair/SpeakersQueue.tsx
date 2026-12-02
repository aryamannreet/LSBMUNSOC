"use client";

import { useState } from "react";
import { YIELD_KINDS, YIELD_LABEL, type YieldKind } from "@/lib/chair";
import type { PortfolioAllocation } from "@/types/database";
import { Btn, inputClass } from "./ui";

interface Props {
  queue: string[];
  portfolios: PortfolioAllocation[];
  mode: "gsl" | "moderated_caucus";
  yieldKind: YieldKind;
  disabled: boolean;
  onModeChange: (mode: "gsl" | "moderated_caucus") => void;
  onYieldChange: (kind: YieldKind) => void;
  onQueueChange: (queue: string[]) => void;
  onOpenLeaderboard: () => void;
}

export function SpeakersQueue({
  queue,
  portfolios,
  mode,
  yieldKind,
  disabled,
  onModeChange,
  onYieldChange,
  onQueueChange,
  onOpenLeaderboard,
}: Props) {
  const [draft, setDraft] = useState("");

  const add = () => {
    const name = draft.trim();
    if (!name) return;
    onQueueChange([...queue, name]);
    setDraft("");
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= queue.length) return;
    const next = [...queue];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onQueueChange(next);
  };

  // Offer present delegations first; absent ones are not suggested.
  const suggestions = portfolios.filter((p) => p.attendance !== "absent");

  return (
    <section aria-labelledby="queue-heading" className="surface-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="queue-heading" className="font-serif text-2xl font-normal text-primary">
          Speakers&apos; queue
        </h2>
        <Btn onClick={onOpenLeaderboard}>History &amp; leaderboard</Btn>
      </div>
      <div className="accent-rule my-4 w-12" />

      <div role="group" aria-label="List type" className="mb-4 flex">
        {(
          [
            ["gsl", "General speakers' list"],
            ["moderated_caucus", "Moderated caucus"],
          ] as const
        ).map(([v, label]) => (
          <button
            key={v}
            type="button"
            aria-pressed={mode === v}
            onClick={() => onModeChange(v)}
            className={`meta-mono -ml-px border px-3 py-2 first:ml-0 ${
              mode === v
                ? "border-primary bg-primary text-on-primary"
                : "border-hairline bg-card text-ink/70 hover:border-primary"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <label htmlFor="queue-add" className="sr-only">
          Add delegation to queue
        </label>
        <input
          id="queue-add"
          list="queue-portfolios"
          className={inputClass}
          placeholder="Add delegation…"
          value={draft}
          maxLength={120}
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
        />
        <datalist id="queue-portfolios">
          {suggestions.map((p) => (
            <option key={p.name} value={p.name} />
          ))}
        </datalist>
        <Btn type="submit" variant="primary" disabled={disabled || !draft.trim()}>
          Add
        </Btn>
      </form>

      {queue.length === 0 ? (
        <p className="mt-4 text-sm text-ink/60">The queue is empty.</p>
      ) : (
        <ol className="mt-4 divide-y divide-hairline border-hairline bg-card">
          {queue.map((name, i) => (
            <li key={`${name}-${i}`} className="flex flex-wrap items-center gap-3 px-3 py-2">
              <span className="meta-mono w-6 text-ink/50">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                {name}
                {i === 0 && <span className="meta-mono ml-2 text-primary">On the floor</span>}
              </span>
              {i === 0 && (
                <span className="flex items-center gap-2">
                  <label htmlFor="yield-kind" className="meta-mono text-ink/60">
                    Yields to
                  </label>
                  <select
                    id="yield-kind"
                    className={`${inputClass} w-auto`}
                    value={yieldKind}
                    onChange={(e) => onYieldChange(e.target.value as YieldKind)}
                  >
                    {YIELD_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {YIELD_LABEL[k]}
                      </option>
                    ))}
                  </select>
                </span>
              )}
              <span className="flex gap-1">
                <Btn aria-label={`Move ${name} up`} disabled={i === 0} onClick={() => move(i, i - 1)}>
                  ↑
                </Btn>
                <Btn
                  aria-label={`Move ${name} down`}
                  disabled={i === queue.length - 1}
                  onClick={() => move(i, i + 1)}
                >
                  ↓
                </Btn>
                <Btn
                  variant="ghost"
                  aria-label={`Remove ${name} without logging`}
                  onClick={() => onQueueChange(queue.filter((_, j) => j !== i))}
                >
                  Remove
                </Btn>
              </span>
            </li>
          ))}
        </ol>
      )}
      <p className="meta-mono mt-3 text-ink/50">
        &quot;Next speaker&quot; logs the speech and its yield to the speech history.
      </p>
    </section>
  );
}
