import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ItemUseConfirmModal } from "../components";

describe("item confirmation preview", () => {
  it("shows the complete selected card and requires an explicit choice", () => {
    const markup = renderToStaticMarkup(
      <ItemUseConfirmModal
        item={{ id: "beer-1", type: "beer" }}
        onCancel={() => undefined}
        onConfirm={() => undefined}
      />,
    );

    expect(markup).toContain('role="dialog"');
    expect(markup).toContain('aria-modal="true"');
    expect(markup).toContain('data-card-kind="beer"');
    expect(markup).toContain("Use Beer?");
    expect(markup).toContain("Eject and discard the next Chamber card.");
    expect(markup).not.toContain("Nothing is consumed until you confirm.");
    expect(markup).not.toContain("Confirm item");
    expect(markup).not.toContain("Selected item");
    expect(markup.indexOf(">Cancel</button>")).toBeLessThan(
      markup.indexOf(">Use Item</button>"),
    );
  });

  it("supports the separate Adrenaline steal confirmation", () => {
    const markup = renderToStaticMarkup(
      <ItemUseConfirmModal
        item={{ id: "medicine-1", type: "expiredMedicine" }}
        confirmLabel="Steal and Use"
        confirmDisabled
        onCancel={() => undefined}
        onConfirm={() => undefined}
      />,
    );

    expect(markup).toContain("Use Expired Medicine?");
    expect(markup).toContain(
      "50% chance to gain 2 health or lose 1 health.",
    );
    expect(markup).toContain('disabled=""');
    expect(markup).toContain(">Steal and Use</button>");
  });
});
