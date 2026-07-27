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

    expect(markup).toContain(
      '<h1 class="adrenaline-title" id="adrenaline-title"',
    );
    expect(markup).toContain(">Steal an item</h1>");
    expect(markup).toContain("Choose one of <strong>Opponent</strong>");
    expect(markup).toContain(
      'class="adrenaline-hand" role="list" aria-label="Items held by Opponent. Swipe horizontally to browse."',
    );
    expect(markup).toContain('tabindex="0"');
    expect(markup.match(/role="listitem"/g)).toHaveLength(8);
    expect(markup).toContain('data-item-id="opponent-item-0"');
    expect(markup).toContain('data-item-id="opponent-item-7"');
  });
});
