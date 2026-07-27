import { describe, expect, it } from "vitest";
import { shouldShowFloatingMusicToggle } from "../App";

describe("floating music control visibility", () => {
  it("hides the control while the winner screen is visible", () => {
    expect(
      shouldShowFloatingMusicToggle("gameOver", false, false),
    ).toBe(false);
  });

  it("keeps the control available during the final public resolution", () => {
    expect(
      shouldShowFloatingMusicToggle("gameOver", false, true),
    ).toBe(true);
  });
});
