import type { GuessRecord } from "@/types/guess";
import type { PropertyRecord } from "@/types/property";

export type HomeProgressSnapshot = {
  submittedCount: number;
  totalCount: number;
  remainingCount: number;
  openCount: number;
  submittedPropertyIds: Set<string>;
};

export function getHomeProgressSnapshot(
  properties: PropertyRecord[],
  guesses: GuessRecord[],
): HomeProgressSnapshot {
  const submittedPropertyIds = new Set(
    guesses.map((guess) => guess.propertyId),
  );
  const totalCount = properties.length;
  const submittedCount = properties.filter((property) =>
    submittedPropertyIds.has(property.id),
  ).length;
  const openCount = properties.filter(
    (property) => property.status === "open",
  ).length;

  return {
    submittedCount,
    totalCount,
    remainingCount: Math.max(totalCount - submittedCount, 0),
    openCount,
    submittedPropertyIds,
  };
}
