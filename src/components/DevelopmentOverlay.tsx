import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, Calendar, Clock, Rocket, X } from 'lucide-react';
import { BloodDropIcon } from './BloodDropIcon';

interface DevelopmentOverlayProps {
  isOpen: boolean;
  onDismiss: () => void;
  onReopen: () => void;
}

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isLaunched: boolean;
}

// Target production go-live: New Year 2027 (January 1, 2027 00:00:00 IST)
const TARGET_LAUNCH_MS = new Date('2027-01-01T00:00:00+05:30').getTime();

function getTimeRemaining(nowMs: number): TimeRemaining {
  const diff = TARGET_LAUNCH_MS - nowMs;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isLaunched: true };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, isLaunched: false };
}

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

export const DevelopmentOverlay: React.FC<DevelopmentOverlayProps> = ({
  isOpen,
  onDismiss,
  onReopen,
}) => {
  const [countdown, setCountdown] = useState<TimeRemaining>(() =>
    getTimeRemaining(Date.now())
  );

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setCountdown(getTimeRemaining(Date.now()));
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onDismiss();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onDismiss]);

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={onReopen}
        aria-label="Open development status notice"
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-slate-900/95 hover:bg-slate-900 text-white px-4 py-2 text-xs font-bold border border-slate-700/80 shadow-xl backdrop-blur-md transition-all cursor-pointer"
      >
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400" />
        </span>
        <span>In Development</span>
        <span className="text-slate-400">•</span>
        <span className="text-amber-300 font-extrabold">Prod: New Year 2027</span>
      </button>
    );
  }

  const countdownBlocks = [
    { label: 'Days', value: padTwo(countdown.days) },
    { label: 'Hours', value: padTwo(countdown.hours) },
    { label: 'Mins', value: padTwo(countdown.minutes) },
    { label: 'Secs', value: padTwo(countdown.seconds) },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dev-overlay-title"
      aria-describedby="dev-overlay-desc"
      onClick={onDismiss}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md"
    >
      <div className="flex min-h-full items-center justify-center p-4">
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200/90 overflow-hidden my-4"
        >
        {/* Dark Hero Header */}
        <div className="relative p-6 sm:p-7 bg-gradient-to-br from-slate-950 via-slate-900 to-blood-950 text-white overflow-hidden">
          <div className="absolute -top-12 -right-12 w-48 h-48 bg-blood-600/25 blur-3xl rounded-full pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-40 h-40 bg-amber-500/10 blur-3xl rounded-full pointer-events-none" />

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close development overlay"
            className="absolute top-4 right-4 p-2 text-white/70 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="relative z-10 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-slate-900 border border-blood-500/40 flex items-center justify-center shadow-md">
                <BloodDropIcon variant="gradient" className="w-5 h-5" />
              </div>
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[11px] font-extrabold uppercase tracking-wider">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400" />
                </span>
                Still in Development
              </span>
            </div>

            <div className="space-y-1.5">
              <h2
                id="dev-overlay-title"
                className="text-2xl sm:text-3xl font-black font-display tracking-tight text-white leading-tight"
              >
                Production Launch on{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blood-400 via-rose-400 to-amber-300">
                  New Year 2027
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 font-medium flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-blood-400 shrink-0" />
                <span>Scheduled Go-Live: January 1, 2027 • FindBlood Tamil Nadu</span>
              </p>
            </div>
          </div>
        </div>

        {/* Body Content */}
        <div className="p-6 sm:p-7 space-y-5">
          <p
            id="dev-overlay-desc"
            className="text-xs sm:text-sm text-slate-600 leading-relaxed"
          >
            <strong className="text-slate-900">FindBlood</strong> is currently under active
            development. Donor matching, hospital inventory tools, and verification workflows are
            being finalized and tested ahead of our full production release on{' '}
            <strong className="text-slate-900">New Year (January 1, 2027)</strong>.
          </p>

          {/* Countdown Box */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-3">
            <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              <span className="flex items-center gap-1.5 text-slate-700">
                <Clock className="w-3.5 h-3.5 text-blood-600" />
                {countdown.isLaunched ? 'Launch Window Reached' : 'Countdown to Production'}
              </span>
              <span className="text-blood-600 flex items-center gap-1">
                <Rocket className="w-3.5 h-3.5" />
                Jan 1, 2027
              </span>
            </div>

            {countdown.isLaunched ? (
              <div className="py-2 text-center text-sm font-extrabold text-emerald-700 bg-emerald-50 rounded-xl border border-emerald-200">
                New Year 2027 Production Rollout in Progress
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2.5">
                {countdownBlocks.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl bg-white border border-slate-200/90 py-2.5 px-2 text-center shadow-2xs"
                  >
                    <div className="text-xl sm:text-2xl font-black font-display text-slate-900 tabular-nums">
                      {item.value}
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {item.label}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Emergency Safety Notice */}
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200/90 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <p className="text-xs text-amber-950 leading-relaxed">
              <strong className="font-extrabold">Preview Notice:</strong> Please do not rely on
              this pre-production preview for urgent medical emergencies. Call{' '}
              <strong className="text-red-700">108 / 112</strong> or contact a licensed hospital
              blood bank directly.
            </p>
          </div>

          {/* CTA Action */}
          <div className="pt-1 flex flex-col gap-2">
            <button
              type="button"
              onClick={onDismiss}
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-blood-600 to-red-600 hover:from-blood-700 hover:to-red-700 text-white font-extrabold text-sm shadow-lg shadow-blood-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>I Understand, Continue to Preview</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};
