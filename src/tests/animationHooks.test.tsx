import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  DiscardPile,
  ItemCard,
  normalizeCardKey,
} from "../components";
import { ITEM_TYPES } from "../game";
import { GameOverScreen } from "../screens";

describe("animation hooks", () => {
  it.each(ITEM_TYPES)("marks a used %s card for its one-shot animation", (type) => {
    const markup = renderToStaticMarkup(
      <ItemCard
        item={{ id: `${type}-test`, type }}
        onUse={() => undefined}
        isUsing
      />,
    );
    const normalizedType = normalizeCardKey(type);

    expect(markup).toContain(`item-card--${normalizedType}`);
    expect(markup).toContain("is-using");
    expect(markup).toContain('aria-busy="true"');
  });

  it("identifies the latest discarded round for distinct entry motion", () => {
    const discardMarkup = renderToStaticMarkup(
      <DiscardPile cards={["blank", "bullet"]} />,
    );

    expect(discardMarkup).toContain(
      "discard-pile__card--bullet discard-pile__card--latest",
    );
  });

  it("marks the winner sheet with its page-slide entrance hook", () => {
    const winnerMarkup = renderToStaticMarkup(
      <GameOverScreen
        winner={{ id: "one", name: "Alex", health: 2, itemsUsed: 3 }}
        loser={{ id: "two", name: "Sam", health: 0, itemsUsed: 1 }}
        turns={7}
        bulletsRevealed={3}
        blanksRevealed={4}
        onRematch={() => undefined}
        onTitle={() => undefined}
      />,
    );

    expect(winnerMarkup).toContain("result-sheet--winner");
  });

});
