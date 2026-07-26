import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TargetSelector } from "../components";

describe("TargetSelector player names", () => {
  it("renders both complete long names in fixed text-fitting slots", () => {
    const markup = renderToStaticMarkup(
      <TargetSelector
        activePlayerId={0}
        otherPlayerId={1}
        activePlayerName="Alexandria Montgomery the Third"
        otherPlayerName="Bartholomew NeverendingSurname"
        selectedTargetId={1}
        onSelectTarget={() => undefined}
      />,
    );

    expect(markup).toContain(
      '<strong class="target-selector__option-name" data-fit-text="player-name">Alexandria Montgomery the Third</strong>',
    );
    expect(markup).toContain(
      '<strong class="target-selector__option-name" data-fit-text="player-name">Bartholomew NeverendingSurname</strong>',
    );
    expect(markup.match(/data-fit-text="player-name"/g)).toHaveLength(2);
  });

  it("keeps the selected state clear with long names", () => {
    const markup = renderToStaticMarkup(
      <TargetSelector
        activePlayerId="self-player"
        otherPlayerId="other-player"
        activePlayerName="The Current Player With A Long Name"
        otherPlayerName="The Opponent With A Long Name"
        selectedTargetId="self-player"
        onSelectTarget={() => undefined}
      />,
    );

    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain("target-selector__option--selected");
    expect(markup).toContain("Selected");
  });
});
