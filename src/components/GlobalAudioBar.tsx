import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Pause, Play, Square, Volume2 } from 'lucide-react';
import {
  seekAudioPlayback,
  stopAudioPlayback,
  togglePauseAudioPlayback,
  useAudioPlayback,
} from '../lib/audio';
import { usePreferences } from '../context/PreferencesContext';
import { TooltipIconButton } from './TooltipIconButton';

function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function GlobalAudioBar() {
  const { status, label, source, elapsedSec, durationSec, showProgress } = useAudioPlayback();
  const { pick } = usePreferences();

  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragFraction, setDragFraction] = useState<number | null>(null);
  const [hoverFraction, setHoverFraction] = useState<number | null>(null);
  const draggingRef = useRef(false);

  const hasTimer = showProgress && durationSec > 0;
  const activeFraction =
    dragFraction !== null
      ? dragFraction
      : hasTimer
        ? Math.min(1, Math.max(0, elapsedSec / durationSec))
        : 0;
  const pct = activeFraction * 100;
  const displayElapsed =
    dragFraction !== null && hasTimer ? dragFraction * durationSec : elapsedSec;

  const computeFraction = (clientX: number): number => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hasTimer) return;
    e.preventDefault();
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const frac = computeFraction(e.clientX);
    setDragFraction(frac);
    if (source === 'html-audio') {
      seekAudioPlayback(frac);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hasTimer) return;
    const frac = computeFraction(e.clientX);
    setHoverFraction(frac);
    if (draggingRef.current) {
      setDragFraction(frac);
      if (source === 'html-audio') {
        seekAudioPlayback(frac);
      }
    }
  };

  const finishScrub = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    const frac = computeFraction(e.clientX);
    setDragFraction(null);
    seekAudioPlayback(frac);
  };

  const handleSliderKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!hasTimer) return;
    const step = 5 / Math.max(5, durationSec);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      seekAudioPlayback(Math.min(1, activeFraction + step));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      seekAudioPlayback(Math.max(0, activeFraction - step));
    }
  };

  return (
    <AnimatePresence>
      {status !== 'idle' && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[min(94vw,540px)] bg-white dark:bg-[#111827] border border-[#CBD5E1] dark:border-[#334155] rounded-xl shadow-lg"
          role="region"
          aria-label={pick('Управление озвучкой', 'Audio playback controls')}
        >
          {hasTimer && (
            <div className="relative group/seek">
              {/* Visual progress track clipped cleanly to top rounded corners */}
              <div className="rounded-t-xl overflow-hidden bg-[#E2E8F0] dark:bg-[#1E293B] h-[3px] group-hover/seek:h-[5px] transition-[height] duration-150">
                <div
                  className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-[width] duration-75 ease-linear"
                  style={{ width: `${pct}%` }}
                />
              </div>

              {/* Hover/drag preview timestamp pill above seek point */}
              {(dragFraction !== null || hoverFraction !== null) && (
                <div
                  className="pointer-events-none absolute -top-7 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#0F172A] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] text-[10px] font-mono tabular-nums shadow-sm"
                  style={{
                    left: `${Math.min(95, Math.max(5, (dragFraction ?? hoverFraction ?? 0) * 100))}%`,
                  }}
                >
                  {formatSeconds((dragFraction ?? hoverFraction ?? 0) * durationSec)}
                </div>
              )}

              {/* Generous invisible hit area for effortless clicking and dragging */}
              <div
                ref={trackRef}
                role="slider"
                tabIndex={0}
                aria-label={pick('Перемотка аудио', 'Seek audio')}
                aria-valuemin={0}
                aria-valuemax={Math.round(durationSec)}
                aria-valuenow={Math.round(displayElapsed)}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishScrub}
                onPointerCancel={finishScrub}
                onPointerLeave={() => {
                  if (!draggingRef.current) setHoverFraction(null);
                }}
                onKeyDown={handleSliderKeyDown}
                className="absolute -top-2.5 left-0 right-0 h-5 cursor-pointer z-20 touch-none focus:outline-none"
              />
            </div>
          )}

          <div className="px-4 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] dark:bg-[#1E3A8A]/50 text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                <Volume2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] flex items-center gap-2 tabular-nums">
                  <span>
                    {status === 'playing'
                      ? pick('Озвучка активна', 'Playing')
                      : pick('Озвучка на паузе', 'Paused')}
                  </span>
                  {hasTimer && (
                    <span>
                      · {formatSeconds(displayElapsed)} / {formatSeconds(durationSec)}
                    </span>
                  )}
                </div>
                <div className="text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                  {label || pick('Английская речь', 'English speech')}
                </div>
              </div>
            </div>

            <div className="w-[84px] flex items-center justify-end gap-1.5 shrink-0">
              <TooltipIconButton
                onClick={togglePauseAudioPlayback}
                tooltip={
                  status === 'playing'
                    ? pick('Пауза', 'Pause')
                    : pick('Дальше', 'Resume')
                }
                variant={status === 'playing' ? 'neutral' : 'primary'}
              >
                {status === 'playing' ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4 fill-current" />
                )}
              </TooltipIconButton>

              <TooltipIconButton
                onClick={stopAudioPlayback}
                tooltip={pick('Стоп', 'Stop')}
                variant="danger"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </TooltipIconButton>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
