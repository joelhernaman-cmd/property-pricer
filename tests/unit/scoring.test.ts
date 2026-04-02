import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateMedian,
  calculatePctDifferenceToMedian,
  calculatePctErrorToSold,
} from "@/features/results/scoring";

void test("calculateMedian returns the middle value for odd-length input", () => {
  assert.equal(calculateMedian([1_100_000, 900_000, 1_000_000]), 1_000_000);
});

void test("calculateMedian averages the two middle values for even-length input", () => {
  assert.equal(
    calculateMedian([1_400_000, 1_000_000, 1_200_000, 1_600_000]),
    1_300_000,
  );
});

void test("calculateMedian handles duplicate values", () => {
  assert.equal(
    calculateMedian([950_000, 950_000, 1_050_000, 1_050_000]),
    1_000_000,
  );
});

void test("calculateMedian throws for an empty input array", () => {
  assert.throws(() => {
    calculateMedian([]);
  }, /at least one value/i);
});

void test("calculateMedian throws for non-finite input values", () => {
  assert.throws(() => {
    calculateMedian([1_000_000, Number.NaN]);
  }, /finite number/i);
});

void test("calculatePctDifferenceToMedian returns the absolute percentage distance", () => {
  assert.equal(calculatePctDifferenceToMedian(1_100_000, 1_000_000), 0.1);
  assert.equal(calculatePctDifferenceToMedian(900_000, 1_000_000), 0.1);
});

void test("calculatePctDifferenceToMedian throws when the median is zero or negative", () => {
  assert.throws(() => {
    calculatePctDifferenceToMedian(1_000_000, 0);
  }, /greater than zero/i);
});

void test("calculatePctErrorToSold returns the absolute sold-price error", () => {
  assert.equal(calculatePctErrorToSold(1_320_000, 1_200_000), 0.1);
  assert.equal(calculatePctErrorToSold(1_080_000, 1_200_000), 0.1);
});

void test("calculatePctErrorToSold throws when the sold price is zero or negative", () => {
  assert.throws(() => {
    calculatePctErrorToSold(1_000_000, -1);
  }, /greater than zero/i);
});
