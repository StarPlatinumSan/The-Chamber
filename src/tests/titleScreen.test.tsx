import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TitleScreen } from "../screens";

function renderTitle(hasSavedMatch: boolean): string {
  return renderToStaticMarkup(
    <TitleScreen
      hasSavedMatch={hasSavedMatch}
      onStart={() => undefined}
      onContinue={() => undefined}
      onHowToPlay={() => undefined}
      onAbout={() => undefined}
    />,
  );
}

describe("mobile title screen structure", () => {
  it("keeps the title inside its centered text-fitting slot", () => {
    const markup = renderTitle(false);

    expect(markup).toContain(
      '<div class="title-heading-slot"><h1 id="game-title" data-fit-text="title">The Chamber</h1></div>',
    );
    expect(markup.match(/id="game-title"/g)).toHaveLength(1);
    expect(markup).toContain('src="/Chamber.png"');
    expect(markup).toContain('class="title-actions"');
    expect(markup).toContain(
      'class="button button-primary button-large"',
    );
    expect(markup).toContain('class="button button-quiet"');
    expect(markup).not.toContain("title-menu-button");
    expect(markup).not.toContain("title-kicker");
  });

  it("does not change the centered wrapper when Continue is available", () => {
    const markup = renderTitle(true);

    expect(markup).toContain('class="title-heading-slot"');
    expect(markup).toContain("Continue Match");
    expect(markup.match(/id="game-title"/g)).toHaveLength(1);
  });
});
