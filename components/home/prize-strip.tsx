import { Gift, Medal, Trophy } from "lucide-react";
import { StatChip } from "@/components/shared/stat-chip";

export function PrizeStrip() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <StatChip
        icon={<Trophy className="h-4 w-4" />}
        label="Weekly prize"
        tone="accent"
        value="$20"
      />
      <StatChip
        icon={<Gift className="h-4 w-4" />}
        label="Sold property"
        tone="success"
        value="$5"
      />
      <StatChip
        icon={<Medal className="h-4 w-4" />}
        label="Season bonuses"
        tone="warning"
        value="$50"
      />
    </div>
  );
}
