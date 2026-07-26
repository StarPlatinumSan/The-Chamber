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
    expect(markup).toContain("Bullets and Empty Chambers");
    expect(markup).toContain("Target Yourself");
    expect(markup).toContain("Target Your Opponent");
    expect(markup).toContain("Items");
    expect(markup).toContain("Health");
    expect(markup).toContain("Privacy Screen");
    expect(markup).toContain("Winning");
    expect(markup).toContain("4 to 6 cards");
  });
});
