import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HowToPlayContent } from "../App";

describe("How to Play guide", () => {
  it("keeps the complete rules split into clear sections", () => {
    const markup = renderToStaticMarkup(
      createElement(HowToPlayContent),
    );

    expect(markup.match(/class="rules-section(?: |")/g)).toHaveLength(8);
    expect(markup).toContain("The Chamber");
    expect(markup).toContain("Bullets and Blanks");
    expect(markup).toContain("Target Yourself");
    expect(markup).toContain("Target Your Opponent");
    expect(markup).toContain("Items");
    expect(markup).toContain("Health");
    expect(markup).toContain("Privacy Screen");
    expect(markup).toContain("Winning");
    expect(markup).toContain("2 to 8 cards");
    expect(markup).toContain("never differ by more than 2");
    expect(markup).toContain("2 items in rounds 1 and 2");
    expect(markup).toContain("3 items in round 3");
    expect(markup).toContain("4 items from round 4 onward");
    expect(markup).toContain("up to 8 items");
  });
});
