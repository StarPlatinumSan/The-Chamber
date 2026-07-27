import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ConfirmHoldButton } from "../components";

describe("ConfirmHoldButton tablet gesture protection", () => {
  it("disables browser touch actions and long-press callouts", () => {
    const markup = renderToStaticMarkup(
      <ConfirmHoldButton onConfirm={() => undefined}>
        Hold to continue
      </ConfirmHoldButton>,
    );

    expect(markup).toContain("touch-action:none");
    expect(markup).toContain("-webkit-touch-callout:none");
    expect(markup).toContain("-webkit-user-select:none");
  });
});
