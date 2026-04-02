import { CalendarRange, MapPinned } from "lucide-react";
import { PrizeStrip } from "@/components/home/prize-strip";
import { CountdownTimer } from "@/components/shared/countdown-timer";
import { StatChip } from "@/components/shared/stat-chip";

type WeekHeroCardProps = {
  weekLabel: string;
  locksAt: Date;
  totalProperties: number;
  submittedCount: number;
};

export function WeekHeroCard({
  weekLabel,
  locksAt,
  totalProperties,
  submittedCount,
}: WeekHeroCardProps) {
  return (
    <section className="surface-card-strong rounded-[2rem] p-5 sm:p-7">
      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.9fr]">
        <div className="space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-[0.34em] text-sky-300/80 uppercase">
              Current week
            </p>
            <div className="space-y-3">
              <h1 className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                {weekLabel}
              </h1>
              <p className="max-w-2xl text-sm leading-6 text-slate-300 sm:text-[15px]">
                Five properties drop across the week. The fastest way to move is
                to finish your open guesses before Thursday 4:00pm Perth time.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <StatChip
              className="justify-start"
              icon={<MapPinned className="h-4 w-4" />}
              label="Properties live"
              value={`${totalProperties}/5`}
            />
            <StatChip
              className="justify-start"
              icon={<CalendarRange className="h-4 w-4" />}
              label="Guesses saved"
              tone={submittedCount === totalProperties ? "success" : "default"}
              value={`${submittedCount}/${totalProperties || 5}`}
            />
          </div>

          <PrizeStrip />
        </div>

        <CountdownTimer
          className="self-start"
          completedLabel="Guess window closed"
          label="Locks Thursday 4:00pm"
          targetDate={locksAt}
        />
      </div>
    </section>
  );
}
