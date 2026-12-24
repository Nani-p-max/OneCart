"use client";

import { useEffect, useRef, useState, type JSX } from "react";
import { motion, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import { Button } from "@/components/ui";

export interface ScrollTrackProps {
  progress: MotionValue<number>;
  activeAct: number;
}

const ACT_INDICES = [1, 2, 3, 4, 5, 6] as const;
const ACT_CHORD_FREQS = [261.63, 329.63, 392.0, 493.88, 523.25, 659.25];

export function ScrollTrack({ progress, activeAct }: ScrollTrackProps): JSX.Element {
  const prefersReducedMotion = useReducedMotion();
  const [soundEnabled, setSoundEnabled] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const prevActRef = useRef<number>(activeAct);

  const fillHeight = useTransform(progress, [0, 1], ["0%", "100%"]);

  const playChime = (ctx: AudioContext, master: GainNode, freq: number) => {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.035, now + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);

    osc.connect(env);
    env.connect(master);
    osc.start(now);
    osc.stop(now + 1.45);
  };

  useEffect(() => {
    if (!soundEnabled) return;
    const ctx = audioCtxRef.current;
    const master = masterGainRef.current;
    if (!ctx || !master) return;

    if (prevActRef.current !== activeAct) {
      prevActRef.current = activeAct;
      const freq = ACT_CHORD_FREQS[(activeAct - 1) % ACT_CHORD_FREQS.length];
      playChime(ctx, master, freq);
    }
  }, [activeAct, soundEnabled]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
        audioCtxRef.current = null;
        masterGainRef.current = null;
      }
    };
  }, []);

  const handleToggleSound = () => {
    if (soundEnabled) {
      if (audioCtxRef.current && masterGainRef.current) {
        const now = audioCtxRef.current.currentTime;
        masterGainRef.current.gain.setTargetAtTime(0.0001, now, 0.08);
      }
      setSoundEnabled(false);
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;

      if (!audioCtxRef.current) {
        const ctx = new AudioCtx();
        const master = ctx.createGain();
        master.gain.value = 0.65;
        master.connect(ctx.destination);
        audioCtxRef.current = ctx;
        masterGainRef.current = master;
      } else if (audioCtxRef.current.state === "suspended") {
        void audioCtxRef.current.resume();
      }

      const ctx = audioCtxRef.current;
      const master = masterGainRef.current;
      if (ctx && master) {
        master.gain.setTargetAtTime(0.65, ctx.currentTime, 0.08);
        const freq = ACT_CHORD_FREQS[(activeAct - 1) % ACT_CHORD_FREQS.length];
        playChime(ctx, master, freq);
        playChime(ctx, master, freq * 1.5);
      }

      prevActRef.current = activeAct;
      setSoundEnabled(true);
    } catch {
      setSoundEnabled(false);
    }
  };

  return (
    <>
      {/* Slim right-edge vertical progress track */}
      <aside
        aria-label="Story progress"
        className="pointer-events-none fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center gap-3 sm:flex lg:right-6"
      >
        <div className="relative h-24 w-px overflow-hidden rounded-full bg-[var(--color-cinema-line)]">
          {!prefersReducedMotion && (
            <motion.div
              className="w-full bg-[var(--color-cinema-ink)]"
              style={{ height: fillHeight }}
            />
          )}
        </div>

        <div className="flex flex-col items-center gap-2">
          {ACT_INDICES.map((act) => {
            const isCurrent = activeAct === act;
            return (
              <span
                key={act}
                aria-current={isCurrent ? "step" : undefined}
                className={`block rounded-full transition-[transform,background-color] duration-200 ${
                  isCurrent
                    ? "h-2 w-2 scale-110 bg-[var(--color-cinema-ink)]"
                    : "h-1.5 w-1.5 bg-[var(--color-cinema-line)]"
                }`}
              />
            );
          })}
        </div>
      </aside>

      {/* Bottom-right muted-by-default ambient chime toggle */}
      <div className="fixed bottom-5 right-5 z-30 sm:bottom-6 sm:right-6">
        <Button
          type="button"
          variant="cinema-ghost"
          size="icon"
          pill
          leftIcon={soundEnabled ? "volume-2" : "volume-x"}
          aria-label={soundEnabled ? "Mute ambient chime" : "Enable ambient chime"}
          aria-pressed={soundEnabled}
          onClick={handleToggleSound}
        />
      </div>
    </>
  );
}
