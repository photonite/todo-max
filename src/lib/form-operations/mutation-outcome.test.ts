import { expect, test } from "vitest";
import { isUncertainMutationStatus } from "./mutation-outcome";

test.each([
  [0, true], [500, true], [503, true], [400, false], [403, false], [409, false],
] as const)("classifies database response status %i", (status, uncertain) => {
  expect(isUncertainMutationStatus(status)).toBe(uncertain);
});
