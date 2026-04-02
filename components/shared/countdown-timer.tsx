"use client";

import { Clock3 } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type CountdownTimerProps = {
  targetDate: string | number | Date;
  label?: string;
  completedLabel?: string;
  className?: string;
};

type CountdownParts = {
  isComplete: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

function getCountdownParts(targetDate: Date, now = new Date()): CountdownParts {
  const distance = targetDate.getTime() - now.getTime();

  if (distance <= 0) {
    return {
      isComplete: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }

  const totalSeconds = Math.floor(distance / 1000);
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;

  return {
    isComplete: false,
    days,
    hours,
    minutes,
    seconds,
  };
}

function formatUnit(value: number) {
  return String(value).padStart(2, "0");
}

export function CountdownTimer({
  targetDate,
  label = "Time remaining",
  completedLabel = "Locked",
  className,
}: CountdownTimerProps) {
  const targetTimestamp = new Date(targetDate).getTime();
  const hasValidTarget = Number.isFinite(targetTimestamp);
  const safeTargetDate = hasValidTarget
    ? new Date(targetTimestamp)
    : new Date(0);
  const [countdown, setCountdown] = useState(() =>
    getCountdownParts(safeTargetDate),
  );

  useEffect(() => {
    setCountdown(getCountdownParts(safeTargetDate));

    const timerId = window.setInterval(() => {
      setCountdown(getCountdownParts(safeTargetDate));
    }, 1000);

    return () => {
      window.clearInterval(timerId);
    };
  }, [targetTimestamp]);

  const isUrgent =
    !countdown.isComplete && countdown.days === 0 && countdown.hours < 24;

  return (
    <div
      className={cn(
        "surface-card rounded-[1.6rem] p-4 sm:p-5",
        isUrgent ? "border-amber-300/20" : "",
        countdown.isComplete ? "border-emerald-400/20" : "",
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <div
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-2xl",
            countdown.isComplete
              ? "bg-emerald-400/12 text-emerald-200"
              : isUrgent
                ? "bg-amber-300/12 text-amber-100"
                : "bg-sky-300/12 text-sky-200",
          )}
        >
          <Clock3 className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-semibold tracking-[0.24em] text-slate-400 uppercase">
            {label}
          </p>
          <p className="mt-1 text-sm font-medium text-slate-200">
            {countdown.isComplete
              ? completedLabel
              : isUrgent
                ? "Closing soon"
                : "Open window"}
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-2">
        {[
          { label: "Days", value: formatUnit(countdown.days) },
          { label: "Hours", value: formatUnit(countdown.hours) },
          { label: "Mins", value: formatUnit(countdown.minutes) },
          { label: "Secs", value: formatUnit(countdown.seconds) },
        ].map((segment) => (
          <div
            className="rounded-2xl border border-white/8 bg-black/10 px-2 py-3 text-center"
            key={segment.label}
          >
            <div className="font-display text-xl font-semibold text-white sm:text-2xl">
              {segment.value}
            </div>
            <div className="mt-1 text-[10px] tracking-[0.2em] text-slate-500 uppercase">
              {segment.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
