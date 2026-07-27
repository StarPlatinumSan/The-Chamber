import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AdrenalineSelectionScreen } from "../App";
import type { ItemCardView } from "../components";

describe("Adrenaline item selection", () => {
  it("keeps a full opponent hand in the scrollable selection rail", () => {
    const types: ItemCardView["type"][] = [
      "loupe",
      "cigarettes",
      "beer",
      "cutter",
      "handcuffs",
      "burnerPhone",
      "expiredMedicine",
      "beer",
    ];
    const opponentItems = types.map((type, index) => ({
      id: `opponent-item-${index}`,
      type,
    }));

    const markup = renderToStaticMarkup(
      <AdrenalineSelectionScreen
        opponentName="Opponent"
        opponentItems={opponentItems}
        eligibleItemIds={opponentItems.map((item) => item.id)}
        onSelect={() => undefined}
      />,
    );

    expect(markup).toContain('class="adrenaline-hand"');
    expect(markup.match(/role="listitem"/g)).toHaveLength(8);
    expect(markup).toContain('data-item-id="opponent-item-0"');
    expect(markup).toContain('data-item-id="opponent-item-7"');
  });
});
