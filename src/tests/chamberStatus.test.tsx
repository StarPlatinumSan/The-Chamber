import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ChamberStatus } from "../components";

describe("ChamberStatus", () => {
  it("shows the total left before the unchanged initial load", () => {
    const markup = renderToStaticMarkup(
      <ChamberStatus
        cardsLeft={5}
        loadedBullets={2}
        loadedBlanks={4}
      />,
    );

    expect(markup).toContain('data-cards-left="5"');
    expect(markup).toContain("Cards left");
    expect(markup).toContain("Initial load");
    expect(markup).toContain('data-round="bullet" data-loaded="2"');
    expect(markup).toContain('data-round="blank" data-loaded="4"');
    expect(markup).toContain('src="/cards/bullet.png"');
    expect(markup).toContain('src="/cards/blank-round.png"');
    expect(markup).toContain("Bullets");
    expect(markup).toContain("Empty chambers");

    expect(markup).not.toContain("Rounds remaining");
    expect(markup).not.toContain("Revealed");
    expect(markup).not.toContain("Cards already removed");
    expect(markup).not.toContain("data-remaining");

    expect(markup.indexOf("Cards left")).toBeLessThan(
      markup.indexOf("Initial load"),
    );
  });

  it("sanitizes each public total without inferring revealed round types", () => {
    const markup = renderToStaticMarkup(
      <ChamberStatus
        cardsLeft={-2}
        loadedBullets={2.9}
        loadedBlanks={-3}
      />,
    );

    expect(markup).toContain('data-cards-left="0"');
    expect(markup).toContain('data-round="bullet" data-loaded="2"');
    expect(markup).toContain('data-round="blank" data-loaded="0"');
    expect(markup).not.toContain("<strong>-");
  });
});
