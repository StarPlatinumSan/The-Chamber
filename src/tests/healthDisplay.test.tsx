import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HealthDisplay, PlayerPanel } from "../components";

describe("remaining health slots", () => {
  it("renders four slots and marks current health as filled", () => {
    const markup = renderToStaticMarkup(
      <HealthDisplay current={3} maximum={4} label="Tom's health" />,
    );

    expect(markup).toContain('role="meter"');
    expect(markup).toContain('aria-valuemax="4"');
    expect(markup).toContain('aria-valuenow="3"');
    expect(markup).toContain('aria-valuetext="3 of 4 health"');
    expect(markup.match(/data-health-slot=/g)).toHaveLength(4);
    expect(markup.match(/data-state="filled"/g)).toHaveLength(3);
    expect(markup.match(/data-state="empty"/g)).toHaveLength(1);
    expect(markup).not.toContain("health-display__value");
  });

  it("keeps the player name and status beside the health display", () => {
    const markup = renderToStaticMarkup(
      <PlayerPanel
        name="Tom"
        currentHealth={2}
        maxHealth={4}
        itemCount={1}
        isActive
        statuses={[
          {
            id: "cutter",
            label: "Cutter armed",
            tone: "warning",
          },
        ]}
      />,
    );

    expect(markup).toContain(">Tom</h2>");
    expect(markup).toContain("Cutter armed");
    expect(markup.match(/data-health-slot=/g)).toHaveLength(4);
    expect(markup.match(/data-state="filled"/g)).toHaveLength(2);
    expect(markup.match(/data-state="empty"/g)).toHaveLength(2);
  });

  it("keeps a complete long player name inside the text-fitting hook", () => {
    const longName = "Alexandria Montgomery Neverending";
    const markup = renderToStaticMarkup(
      <PlayerPanel
        name={longName}
        currentHealth={4}
        maxHealth={4}
        itemCount={2}
      />,
    );

    expect(markup).toContain(`>${longName}</h2>`);
    expect(markup).toContain('data-fit-text="player-name"');
    expect(markup).not.toContain("...");
  });
});
