import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ReloadAnnouncement } from "../screens";

describe("reload announcement labels", () => {
  it("uses the Blank label beside the announced count", () => {
    const markup = renderToStaticMarkup(
      <ReloadAnnouncement
        playerName="Alex"
        bullets={2}
        blanks={3}
        onContinue={() => undefined}
      />,
    );

    expect(markup).toContain('aria-label="2 bullets and 3 blank rounds"');
    expect(markup).toContain("<span>Blank</span>");
    expect(markup).not.toContain("<span>Empty</span>");
    expect(markup).not.toContain("Empty chamber");
    expect(markup).not.toContain("empty chamber");
  });
});
