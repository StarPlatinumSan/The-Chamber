import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  DiscardPile,
  ItemCard,
  normalizeCardKey,
} from "../components";
import { ITEM_TYPES } from "../game";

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

});
