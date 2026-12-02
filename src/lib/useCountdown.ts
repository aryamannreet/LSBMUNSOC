"use client";

import { useCallback, useEffect, useRef, useState } from "react";

let audioCtx: AudioContext | null = null;

/** Create/resume the AudioContext. Call from a user gesture (Start click). */
export function primeAudio() {
  try {
    if (!audioCtx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      audioCtx = new Ctor();
    }
    if (audioCtx.state === "suspended") void audioCtx.resume();
  } catch {
    /* audio is a nicety; never block the timer */
  }
}

/** Subtle two-note chime. */
export function playChime() {
  if (!audioCtx) return;
  const ctx = audioCtx;
  const now = ctx.currentTime;
  [660, 880].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    const t0 = now + i * 0.22;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.12, t0 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 1);
  });
}

/** Wall-clock countdown (immune to throttled intervals). */
export function useCountdown(initialSeconds: number, onDone?: () => void) {
  const [totalMs, setTotalMs] = useState(initialSeconds * 1000);
  const [remainingMs, setRemainingMs] = useState(initialSeconds * 1000);
  const [running, setRunning] = useState(false);
  const endAt = useRef(0);
  const doneRef = useRef(onDone);

  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const rem = endAt.current - Date.now();
      if (rem <= 0) {
        clearInterval(id);
        setRemainingMs(0);
        setRunning(false);
        doneRef.current?.();
      } else {
        setRemainingMs(rem);
      }
    }, 100);
    return () => clearInterval(id);
  }, [running]);

  const start = useCallback(() => {
    if (remainingMs <= 0) return;
    primeAudio();
    endAt.current = Date.now() + remainingMs;
    setRunning(true);
  }, [remainingMs]);

  const pause = useCallback(() => {
    setRemainingMs(Math.max(0, endAt.current - Date.now()));
    setRunning(false);
  }, []);

  const reset = useCallback(
    (seconds?: number) => {
      const next = seconds !== undefined ? seconds * 1000 : totalMs;
      setRunning(false);
      setTotalMs(next);
      setRemainingMs(next);
    },
    [totalMs],
  );

  return {
    running,
    remainingSeconds: remainingMs / 1000,
    totalSeconds: totalMs / 1000,
    elapsedSeconds: Math.max(0, Math.round((totalMs - remainingMs) / 1000)),
    start,
    pause,
    reset,
  };
}
