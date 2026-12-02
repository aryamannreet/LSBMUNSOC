"use client";

import { useState } from "react";
import { formatClock } from "@/lib/chair";
import type { useCountdown } from "@/lib/useCountdown";
import { Btn, inputClass } from "./ui";

type Timer = ReturnType<typeof useCountdown>;

function Clock({
  label,
  timer,
  children,
  extra,
}: {
  label: string;
  timer: Timer;
  children?: React.ReactNode;
  extra?: React.ReactNode;
}) {
  const done = timer.remainingSeconds <= 0;
  const pct = timer.totalSeconds > 0 ? (timer.remainingSeconds / timer.totalSeconds) * 100 : 0;
  return (
    <div className="surface-card p-5">
      <div className="flex items-center justify-between">
        <h3 className="meta-mono text-ink/70">{label}</h3>
        <span className="meta-mono text-ink/60">{timer.running ? "Running" : done ? "Time" : "Paused"}</span>
      </div>
      <p
        role="timer"
        aria-label={`${label} remaining`}
        className="my-3 font-mono text-7xl font-medium leading-none tabular-nums text-primary md:text-8xl"
      >
        {formatClock(timer.remainingSeconds)}
      </p>
      <div className="h-0.5 w-full bg-hairline" aria-hidden="true">
        <div
          className="h-full origin-left bg-primary transition-transform duration-200 ease-linear"
          style={{ transform: `scaleX(${Math.min(1, Math.max(0, pct / 100))})` }}
        />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {timer.running ? (
          <Btn variant="primary" onClick={timer.pause}>Pause</Btn>
        ) : (
          <Btn variant="primary" onClick={timer.start} disabled={done}>
            {timer.remainingSeconds < timer.totalSeconds && !done ? "Resume" : "Start"}
          </Btn>
        )}
        <Btn onClick={() => timer.reset()}>Reset</Btn>
        {children}
      </div>
      {extra && <div className="mt-4">{extra}</div>}
    </div>
  );
}

interface Props {
  speaker: Timer;
  caucus: Timer;
  speakingSeconds: number;
  currentSpeaker: string | null;
  onSpeakingSecondsChange: (seconds: number) => void;
  onNextSpeaker: () => void;
  busy: boolean;
}

export function DualTimers({
  speaker,
  caucus,
  speakingSeconds,
  currentSpeaker,
  onSpeakingSecondsChange,
  onNextSpeaker,
  busy,
}: Props) {
  const [speakerDraft, setSpeakerDraft] = useState(String(speakingSeconds));
  const [caucusMinutes, setCaucusMinutes] = useState("10");

  return (
    <section aria-label="Timers" className="grid gap-4 lg:grid-cols-2">
      <Clock
        label={currentSpeaker ? `Speaker time · ${currentSpeaker}` : "Speaker time"}
        timer={speaker}
        extra={
          <div className="flex items-center gap-2">
            <label htmlFor="speaker-seconds" className="meta-mono text-ink/60">
              Seconds per speech
            </label>
            <input
              id="speaker-seconds"
              type="number"
              min={5}
              max={3600}
              inputMode="numeric"
              className={`${inputClass} w-24 font-mono tabular-nums`}
              value={speakerDraft}
              onChange={(e) => setSpeakerDraft(e.target.value)}
              onBlur={() => {
                const n = Number.parseInt(speakerDraft, 10);
                if (Number.isInteger(n) && n >= 5 && n <= 3600) {
                  if (n !== speakingSeconds) onSpeakingSecondsChange(n);
                } else {
                  setSpeakerDraft(String(speakingSeconds));
                }
              }}
            />
          </div>
        }
      >
        <Btn onClick={onNextSpeaker} disabled={busy || !currentSpeaker}>
          Next speaker
        </Btn>
      </Clock>

      <Clock
        label="Caucus time"
        timer={caucus}
        extra={
          <div className="flex items-center gap-2">
            <label htmlFor="caucus-minutes" className="meta-mono text-ink/60">
              Caucus minutes
            </label>
            <input
              id="caucus-minutes"
              type="number"
              min={1}
              max={180}
              inputMode="numeric"
              className={`${inputClass} w-24 font-mono tabular-nums`}
              value={caucusMinutes}
              onChange={(e) => setCaucusMinutes(e.target.value)}
              onBlur={() => {
                const n = Number.parseInt(caucusMinutes, 10);
                if (Number.isInteger(n) && n >= 1 && n <= 180) caucus.reset(n * 60);
                else setCaucusMinutes(String(Math.round(caucus.totalSeconds / 60)));
              }}
            />
          </div>
        }
      />
    </section>
  );
}
