function assertFiniteNumber(value: number, label: string) {
  if (!Number.isFinite(value)) {
    throw new Error(`${label} must be a finite number.`);
  }
}

function assertPositiveNumber(value: number, label: string) {
  assertFiniteNumber(value, label);

  if (value <= 0) {
    throw new Error(`${label} must be greater than zero.`);
  }
}

export function calculateMedian(values: readonly number[]) {
  if (values.length === 0) {
    throw new Error("Median requires at least one value.");
  }

  const sortedValues = [...values]
    .map((value) => {
      assertFiniteNumber(value, "Median value");
      return value;
    })
    .sort((left, right) => left - right);
  const middleIndex = Math.floor(sortedValues.length / 2);

  if (sortedValues.length % 2 === 1) {
    return sortedValues[middleIndex] as number;
  }

  const lowerValue = sortedValues[middleIndex - 1] as number;
  const upperValue = sortedValues[middleIndex] as number;

  return (lowerValue + upperValue) / 2;
}

export function calculatePctDifferenceToMedian(guess: number, median: number) {
  assertFiniteNumber(guess, "Guess");
  assertPositiveNumber(median, "Median");

  return Math.abs(guess - median) / median;
}

export function calculatePctErrorToSold(guess: number, soldPrice: number) {
  assertFiniteNumber(guess, "Guess");
  assertPositiveNumber(soldPrice, "Sold price");

  return Math.abs(guess - soldPrice) / soldPrice;
}
