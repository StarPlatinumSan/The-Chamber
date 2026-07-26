import { describe, expect, it } from "vitest";
import { calculateFittedFontSize } from "../components";

describe("single-line text fitting", () => {
  it("keeps the configured font size when the text already fits", () => {
    expect(calculateFittedFontSize(20, 180, 120)).toBe(20);
  });

  it("shrinks proportionally when text exceeds its fixed slot", () => {
    expect(calculateFittedFontSize(20, 100, 200)).toBeCloseTo(9.8);
  });

  it("keeps a positive size for extreme names", () => {
    expect(calculateFittedFontSize(20, 1, 10_000)).toBe(1);
  });

  it("does not alter the size before a measurable width exists", () => {
    expect(calculateFittedFontSize(20, 0, 200)).toBe(20);
  });
});
