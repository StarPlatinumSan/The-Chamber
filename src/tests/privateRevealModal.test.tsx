import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PrivateRevealModal } from "../components";

describe("private card reveal layout", () => {
  it("starts behind a secure reveal gate without exposing the card", () => {
    const markup = renderToStaticMarkup(
      <PrivateRevealModal
        card="blank"
        playerName="Alex"
        onHide={() => undefined}
      />,
    );

    expect(markup).toContain("private-reveal-modal__sheet");
    expect(markup).toContain("private-reveal-overlay--locked");
    expect(markup).toContain(
      '<h2 class="modal__title visually-hidden"',
    );
    expect(markup).toContain("Alex&#x27;s private card reveal");
    expect(markup).toContain("Hide the phone first");
    expect(markup).not.toContain("private-reveal-gate__seal");
    expect(markup).toContain(
      "Make sure only Alex can see the screen before revealing the card.",
    );
    expect(markup).toContain(">Reveal Private Card</button>");
    expect(markup).not.toContain('data-card-kind="blank"');
    expect(markup).not.toContain("The next card is: BLANK ROUND");
    expect(markup).not.toContain(">Hide Information</button>");
    expect(markup).not.toContain("Private for Alex");
    expect(markup).not.toContain(
      "Keep this screen hidden from the other player.",
    );
  });
});
