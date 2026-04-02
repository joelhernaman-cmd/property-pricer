import type { PropertyStatus } from "@/types/property";

export const MAX_GUESS_NOTE_LENGTH = 120;

export type GuessFieldName = "bestGuess" | "lowGuess" | "highGuess" | "note";

export type GuessValidationErrors = Partial<
  Record<GuessFieldName | "form", string>
>;

export type GuessSubmissionInput = {
  bestGuess: unknown;
  lowGuess: unknown;
  highGuess: unknown;
  note?: unknown;
};

export type ValidatedGuessSubmission = {
  bestGuess: number;
  lowGuess: number;
  highGuess: number;
  note: string | null;
};

export type GuessWindowState = {
  isEditable: boolean;
  state: "scheduled" | "open" | "locked" | "sold" | "withdrawn" | "unresolved";
  title: string;
  description: string;
};

function normalizeStringValue(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return typeof value === "string" ? value : "";
}

function parseGuessNumber(value: unknown) {
  const normalized = normalizeStringValue(value).replace(/[^\d]/g, "");

  if (normalized.length === 0) {
    return null;
  }

  const parsed = Number(normalized);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }

  return Math.round(parsed);
}

export function sanitizeGuessNumberInput(value: string) {
  return value.replace(/[^\d]/g, "");
}

export function getGuessWindowState({
  propertyStatus,
  opensAt,
  locksAt,
  now = new Date(),
}: {
  propertyStatus: PropertyStatus;
  opensAt: Date;
  locksAt: Date;
  now?: Date;
}): GuessWindowState {
  if (propertyStatus === "sold") {
    return {
      isEditable: false,
      state: "sold",
      title: "Sold",
      description:
        "Guessing is closed because this property has already been marked sold.",
    };
  }

  if (propertyStatus === "withdrawn") {
    return {
      isEditable: false,
      state: "withdrawn",
      title: "Withdrawn",
      description:
        "Guessing is closed because this property was withdrawn from the game.",
    };
  }

  if (propertyStatus === "unresolved") {
    return {
      isEditable: false,
      state: "unresolved",
      title: "Unresolved",
      description:
        "Guessing is closed while this property stays unresolved for scoring.",
    };
  }

  if (propertyStatus === "locked") {
    return {
      isEditable: false,
      state: "locked",
      title: "Locked",
      description:
        "Guess editing closed at Thursday 4:00pm Perth time for this property.",
    };
  }

  if (now < opensAt) {
    return {
      isEditable: false,
      state: "scheduled",
      title: "Opens soon",
      description:
        "Guessing opens Monday 8:00am Perth time once the weekly window goes live.",
    };
  }

  if (now >= locksAt) {
    return {
      isEditable: false,
      state: "locked",
      title: "Locked",
      description:
        "Guess editing closed at Thursday 4:00pm Perth time for this property.",
    };
  }

  return {
    isEditable: true,
    state: "open",
    title: "Open for guesses",
    description:
      "Save or update your best, low, and high range any time before Thursday 4:00pm Perth time.",
  };
}

export function validateGuessSubmissionInput(input: GuessSubmissionInput):
  | {
      success: true;
      data: ValidatedGuessSubmission;
    }
  | {
      success: false;
      errors: GuessValidationErrors;
    } {
  const bestGuess = parseGuessNumber(input.bestGuess);
  const lowGuess = parseGuessNumber(input.lowGuess);
  const highGuess = parseGuessNumber(input.highGuess);
  const note = normalizeStringValue(input.note).trim();
  const errors: GuessValidationErrors = {};

  if (bestGuess === null) {
    errors.bestGuess = "Enter your best guess using numbers only.";
  }

  if (lowGuess === null) {
    errors.lowGuess = "Enter your low guess using numbers only.";
  }

  if (highGuess === null) {
    errors.highGuess = "Enter your high guess using numbers only.";
  }

  if (note.length > MAX_GUESS_NOTE_LENGTH) {
    errors.note = `Keep your note under ${MAX_GUESS_NOTE_LENGTH} characters.`;
  }

  if (lowGuess !== null && bestGuess !== null && lowGuess > bestGuess) {
    errors.lowGuess =
      "Your low guess must be less than or equal to best guess.";
  }

  if (bestGuess !== null && highGuess !== null && bestGuess > highGuess) {
    errors.highGuess =
      "Your high guess must be greater than or equal to best guess.";
  }

  if (Object.keys(errors).length > 0) {
    return {
      success: false,
      errors,
    };
  }

  return {
    success: true,
    data: {
      bestGuess: bestGuess as number,
      lowGuess: lowGuess as number,
      highGuess: highGuess as number,
      note: note.length > 0 ? note : null,
    },
  };
}
