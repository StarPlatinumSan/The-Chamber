import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ItemHand } from "../components";

describe("ItemHand scroll affordance", () => {
  it("makes a multi-card hand visibly scrollable", () => {
    const markup = renderToStaticMarkup(
      <ItemHand
        items={[
          { id: "beer-1", type: "beer" },
          { id: "loupe-1", type: "loupe" },
        ]}
        showHeader={false}
      />,
    );

    expect(markup).toContain("Swipe or scroll to see every card");
    expect(markup).toContain("item-hand__scroll-region--overflow-cue");
    expect(markup).toContain("Your items, horizontally scrollable");
    expect(markup).toContain('tabindex="0"');
  });

  it("does not show the cue for a single card", () => {
    const markup = renderToStaticMarkup(
      <ItemHand
        items={[{ id: "beer-1", type: "beer" }]}
        showHeader={false}
      />,
    );

    expect(markup).not.toContain("Swipe or scroll to see every card");
    expect(markup).not.toContain("item-hand__scroll-region--overflow-cue");
  });

  it("marks only newly drawn cards in stagger order", () => {
    const items = [
      { id: "beer-old", type: "beer" as const },
      { id: "loupe-new", type: "loupe" as const },
      { id: "cutter-new", type: "cutter" as const },
    ];
    const markup = renderToStaticMarkup(
      <ItemHand
        items={items}
        newlyDrawnItemIds={["loupe-new", "cutter-new"]}
        showHeader={false}
      />,
    );
    const entries = markup.match(/<div role="listitem"[^>]*>/g) ?? [];

    expect(entries).toHaveLength(3);
    expect(entries[0]).not.toContain("item-hand__entry--drawing");
    expect(entries[0]).not.toContain("data-draw-order");
    expect(entries[1]).toContain("item-hand__entry--drawing");
    expect(entries[1]).toContain('data-draw-order="0"');
    expect(entries[1]).toContain("--item-draw-delay:0ms");
    expect(entries[2]).toContain("item-hand__entry--drawing");
    expect(entries[2]).toContain('data-draw-order="1"');
    expect(entries[2]).toContain("--item-draw-delay:75ms");
  });

  it("does not replay draw hooks after the pending IDs are cleared", () => {
    const markup = renderToStaticMarkup(
      <ItemHand
        items={[
          { id: "beer-1", type: "beer" },
          { id: "loupe-1", type: "loupe" },
        ]}
        newlyDrawnItemIds={[]}
        showHeader={false}
      />,
    );

    expect(markup).not.toContain("item-hand__entry--drawing");
    expect(markup).not.toContain("data-draw-order");
  });
});
