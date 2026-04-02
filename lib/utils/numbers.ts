const WHOLE_NUMBER_FORMATTER = new Intl.NumberFormat("en-AU", {
  maximumFractionDigits: 0,
});

export function formatWholeNumber(value: number) {
  return WHOLE_NUMBER_FORMATTER.format(Math.round(value));
}

export function formatAudCurrency(value: number) {
  return `$${formatWholeNumber(value)}`;
}

export function formatPercentage(value: number, fractionDigits = 1) {
  return `${(value * 100).toFixed(fractionDigits)}%`;
}
