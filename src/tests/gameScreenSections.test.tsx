import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GameScreen, type GamePlayerView } from "../screens";

const players: readonly [GamePlayerView, GamePlayerView] = [
  {
    id: 0,
    name: "Tom",
    health: 3,
    maxHealth: 4,
    itemCount: 2,
    statuses: [
      {
        id: "cutter",
        label: "Cutter armed",
        tone: "warning",
      },
    ],
  },
  {
    id: 1,
    name: "Andrei",
    health: 4,
    maxHealth: 4,
    itemCount: 4,
    statuses: [],
  },
];

function renderGameScreen(): string {
  return renderToStaticMarkup(
    <GameScreen
      players={players}
      activePlayer={0}
      cardsLeft={5}
      announcedBullets={2}
      announcedBlanks={4}
      activeItems={[]}
      selectedTarget={null}
      publicEvents={["Tom's turn began."]}
      canUseItem={() => false}
      onUseItem={() => undefined}
      onSelectTarget={() => undefined}
      onPullTrigger={() => undefined}
      musicMuted={false}
      onToggleMusic={() => undefined}
      onOpenSettings={() => undefined}
    />,
  );
}

describe("GameScreen sections", () => {
  it("orders Chamber, Aim & Pull, and Items with Aim & Pull selected", () => {
    const markup = renderGameScreen();
    const chamberTab = markup.indexOf(">Chamber</span>");
    const actionTab = markup.indexOf(">Aim &amp; Pull</span>");
    const itemsTab = markup.indexOf(">Items</span>");

    expect(chamberTab).toBeGreaterThan(-1);
    expect(actionTab).toBeGreaterThan(chamberTab);
    expect(itemsTab).toBeGreaterThan(actionTab);
    expect(markup).not.toContain("game-section-tab-players");
    expect(markup).not.toContain("game-section-panel-players");
    expect(markup).toContain(
      'id="game-section-tab-action" class="game-section-tab game-section-tab--action" aria-controls="game-section-panel-action" aria-selected="true"',
    );
    expect(markup).toContain("game-menu-track--action");
  });

  it("keeps inactive sections inert and presents only the required actions", () => {
    const markup = renderGameScreen();

    expect(markup).toContain(
      'id="game-section-panel-chamber" role="tabpanel" aria-labelledby="game-section-tab-chamber" aria-hidden="true" inert=""',
    );
    expect(markup).toContain(
      'id="game-section-panel-items" role="tabpanel" aria-labelledby="game-section-tab-items" aria-hidden="true" inert=""',
    );
    expect(markup).toContain("Choose a target");
    expect(markup).toContain("Select a target");
    expect(markup).toContain("Cutter armed");
    expect(markup).not.toContain("Section 1 of 3");
    expect(markup).not.toContain("Section 2 of 3");
    expect(markup).not.toContain("Section 3 of 3");
    expect(markup).not.toContain("turn-step__number");
    expect(markup).not.toContain("Not selected");
    expect(markup).not.toContain("item spaces used");
    expect(markup).not.toContain("Andrei&#x27;s hidden items");
  });

  it("shows the total left before the initial load without reveal identities", () => {
    const markup = renderGameScreen();

    expect(markup).toContain('data-cards-left="5"');
    expect(markup).toContain("Cards left");
    expect(markup).toContain("Initial load");
    expect(markup).toContain('data-round="bullet" data-loaded="2"');
    expect(markup).toContain('data-round="blank" data-loaded="4"');
    expect(markup).toContain('src="/cards/bullet.png"');
    expect(markup).toContain('src="/cards/blank-round.png"');
    expect(markup).not.toContain("data-remaining");
    expect(markup).not.toContain("Revealed so far");
    expect(markup).not.toContain("of 6 loaded");
    expect(markup).not.toContain("Face-down cards");
  });

  it("keeps table utilities in the drawer and the public log out of Items", () => {
    const markup = renderGameScreen();

    expect(markup).toContain(
      'id="game-wheel-menu-toggle" class="button button-quiet game-wheel-menu-toggle" aria-expanded="false" aria-controls="game-utility-drawer"',
    );
    expect(markup).toContain('class="game-utility-wheel"');
    expect(markup).toContain("<span>Music</span><strong>On</strong>");
    expect(markup).toContain("<span>Settings</span>");
    expect(markup).toContain("<span>Log</span>");
    expect(markup).toContain(
      'id="game-utility-log" class="game-utility-log" aria-hidden="true" inert="" hidden=""',
    );
    expect(markup).toContain("Tom&#x27;s turn began.");
    expect(markup).not.toContain("Public information only");
    expect(markup).not.toContain("Table log");
    expect(markup).not.toContain("game-log-section");
    expect(markup).not.toContain("Items &amp; Log");
  });
});
