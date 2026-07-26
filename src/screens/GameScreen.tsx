import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { ItemCardView, StatusView } from "../components";
import {
  ChamberStatus,
  ItemHand,
  ItemUseConfirmModal,
  PlayerPanel,
  PublicEventLog,
  TargetSelector,
  useAutoFitText,
} from "../components";

const GAME_SECTIONS = ["chamber", "action", "items"] as const;
type GameSection = (typeof GAME_SECTIONS)[number];
const ITEM_USE_ANIMATION_MS = 560;
const ITEM_DRAW_ANIMATION_MS = 460;
const ITEM_DRAW_STAGGER_MS = 75;
const MAX_ITEM_DRAW_STAGGER_STEPS = 3;

export interface GamePlayerView {
  id: 0 | 1;
  name: string;
  health: number;
  maxHealth: number;
  itemCount: number;
  statuses: readonly StatusView[];
}

interface GameScreenProps {
  players: readonly [GamePlayerView, GamePlayerView];
  activePlayer: 0 | 1;
  cardsLeft: number;
  announcedBullets: number;
  announcedBlanks: number;
  activeItems: readonly ItemCardView[];
  newlyDrawnItemIds?: readonly string[];
  selectedTarget: 0 | 1 | null;
  publicEvents: readonly string[];
  canUseItem: (itemId: string) => boolean;
  onUseItem: (itemId: string) => void;
  onSelectTarget: (target: 0 | 1) => void;
  onPullTrigger: () => void;
  musicMuted: boolean;
  onToggleMusic: () => void;
  onOpenSettings: () => void;
  onItemDrawAnimationStart?: (itemIds: readonly string[]) => void;
}

export function GameScreen({
  players,
  activePlayer,
  cardsLeft,
  announcedBullets,
  announcedBlanks,
  activeItems,
  newlyDrawnItemIds = [],
  selectedTarget,
  publicEvents,
  canUseItem,
  onUseItem,
  onSelectTarget,
  onPullTrigger,
  musicMuted,
  onToggleMusic,
  onOpenSettings,
  onItemDrawAnimationStart,
}: GameScreenProps) {
  const active = players[activePlayer];
  const opponentIndex = activePlayer === 0 ? 1 : 0;
  const opponent = players[opponentIndex];
  const shotReady = selectedTarget !== null;
  const targetName =
    selectedTarget === null ? null : players[selectedTarget].name;
  const turnLabel = `${active.name}'s turn`;
  const triggerLabel = targetName ? `Pull at ${targetName}` : "Select a target";
  const turnLabelRef = useAutoFitText<HTMLElement>(turnLabel);
  const triggerLabelRef = useAutoFitText<HTMLElement>(triggerLabel);
  const [activeSection, setActiveSection] =
    useState<GameSection>("action");
  const [utilityDrawerOpen, setUtilityDrawerOpen] = useState(false);
  const [utilityLogOpen, setUtilityLogOpen] = useState(false);
  const [pendingItem, setPendingItem] = useState<ItemCardView | null>(null);
  const [activatingItemId, setActivatingItemId] = useState<string | null>(null);
  const [drawingItemIds, setDrawingItemIds] = useState<readonly string[]>([]);
  const actionHeadingRef = useRef<HTMLHeadingElement>(null);
  const utilityMenuButtonRef = useRef<HTMLButtonElement>(null);
  const itemUseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const itemDrawTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const itemDrawStartedRef = useRef(false);

  useEffect(() => {
    if (itemDrawTimerRef.current !== null) {
      clearTimeout(itemDrawTimerRef.current);
      itemDrawTimerRef.current = null;
    }
    itemDrawStartedRef.current = false;
    setDrawingItemIds([]);
    setActiveSection("action");
    setUtilityDrawerOpen(false);
    setUtilityLogOpen(false);
    setPendingItem(null);
    const focusFrame = requestAnimationFrame(() => {
      actionHeadingRef.current?.focus();
    });
    return () => cancelAnimationFrame(focusFrame);
  }, [activePlayer]);

  useEffect(
    () => () => {
      if (itemUseTimerRef.current !== null) {
        clearTimeout(itemUseTimerRef.current);
      }
      if (itemDrawTimerRef.current !== null) {
        clearTimeout(itemDrawTimerRef.current);
      }
    },
    [],
  );

  const selectSection = (section: GameSection) => {
    setActiveSection(section);
    if (section !== "items" || itemDrawStartedRef.current) {
      return;
    }

    itemDrawStartedRef.current = true;
    const pendingIds = new Set(newlyDrawnItemIds);
    const itemIdsToAnimate = activeItems
      .filter((item) => pendingIds.has(item.id))
      .map((item) => item.id);
    if (itemIdsToAnimate.length === 0) {
      return;
    }

    setDrawingItemIds(itemIdsToAnimate);
    onItemDrawAnimationStart?.(itemIdsToAnimate);
    const staggerSteps = Math.min(
      Math.max(0, itemIdsToAnimate.length - 1),
      MAX_ITEM_DRAW_STAGGER_STEPS,
    );
    itemDrawTimerRef.current = setTimeout(() => {
      itemDrawTimerRef.current = null;
      setDrawingItemIds([]);
    }, ITEM_DRAW_ANIMATION_MS + staggerSteps * ITEM_DRAW_STAGGER_MS);
  };

  const handleSectionKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    section: GameSection,
  ) => {
    const currentIndex = GAME_SECTIONS.indexOf(section);
    let nextIndex = currentIndex;

    if (event.key === "ArrowLeft") {
      nextIndex =
        (currentIndex - 1 + GAME_SECTIONS.length) % GAME_SECTIONS.length;
    } else if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % GAME_SECTIONS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = GAME_SECTIONS.length - 1;
    } else {
      return;
    }

    const nextSection = GAME_SECTIONS[nextIndex];
    if (nextSection === undefined) {
      return;
    }

    event.preventDefault();
    selectSection(nextSection);
    requestAnimationFrame(() => {
      document.getElementById(`game-section-tab-${nextSection}`)?.focus();
    });
  };

  const activateMenuItem = (itemId: string) => {
    if (activatingItemId !== null) {
      return;
    }

    setActivatingItemId(itemId);
    const reduceMotion =
      typeof window !== "undefined"
      && typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    itemUseTimerRef.current = setTimeout(() => {
      itemUseTimerRef.current = null;
      setActivatingItemId(null);
      onUseItem(itemId);
      requestAnimationFrame(() => {
        document.getElementById("game-section-tab-items")?.focus();
      });
    }, reduceMotion ? 0 : ITEM_USE_ANIMATION_MS);
  };

  const handleMenuItemUse = (itemId: string) => {
    if (activatingItemId !== null || pendingItem !== null) {
      return;
    }

    const item = activeItems.find((candidate) => candidate.id === itemId);
    if (!item || !canUseItem(itemId)) {
      return;
    }

    setPendingItem(item);
  };

  const confirmMenuItemUse = () => {
    if (pendingItem === null) {
      return;
    }

    if (!canUseItem(pendingItem.id)) {
      setPendingItem(null);
      return;
    }

    const itemId = pendingItem.id;
    setPendingItem(null);
    activateMenuItem(itemId);
  };

  const handleUtilityDrawerToggle = () => {
    if (utilityDrawerOpen) {
      setUtilityLogOpen(false);
    }
    setUtilityDrawerOpen(!utilityDrawerOpen);
  };

  const closeUtilityDrawer = () => {
    setUtilityDrawerOpen(false);
    setUtilityLogOpen(false);
    requestAnimationFrame(() => {
      utilityMenuButtonRef.current?.focus();
    });
  };

  const playerPanel = (player: GamePlayerView, compact = false) => (
    <PlayerPanel
      key={player.id}
      name={player.name}
      currentHealth={player.health}
      maxHealth={player.maxHealth}
      itemCount={player.itemCount}
      statuses={player.statuses}
      isActive={player.id === activePlayer}
      isOpponent={player.id !== activePlayer}
      compact={compact}
    />
  );

  return (
    <>
      <main
        className="game-shell game-shell--sections"
        data-animating-item={activatingItemId ?? undefined}
      >
      <header className="game-command-header">
        <div
          className="score-rail"
          role="group"
          aria-label="Player health and status"
        >
          {playerPanel(players[0], true)}
          {playerPanel(players[1], true)}
        </div>

        <div className="game-topbar">
          <div className="turn-plate" aria-live="polite">
            <strong
              ref={turnLabelRef}
              data-fit-text="player-name"
            >
              {turnLabel}
            </strong>
          </div>
          <div className="game-topbar-actions">
            <button
              type="button"
              id="game-wheel-menu-toggle"
              ref={utilityMenuButtonRef}
              className="button button-quiet game-wheel-menu-toggle"
              aria-expanded={utilityDrawerOpen}
              aria-controls="game-utility-drawer"
              disabled={activatingItemId !== null}
              onClick={handleUtilityDrawerToggle}
            >
              Menu
            </button>
          </div>
        </div>

        <div
          className={`game-wheel-navigation game-wheel-navigation--${activeSection}`}
        >
          <nav
            className="game-section-tabs"
            role="tablist"
            aria-label="Game sections"
            aria-orientation="horizontal"
          >
            {GAME_SECTIONS.map((section) => {
              const selected = section === activeSection;
              const label =
                section === "chamber"
                  ? "Chamber"
                  : section === "action"
                    ? "Aim & Pull"
                    : "Items";
              return (
                <button
                  type="button"
                  role="tab"
                  id={`game-section-tab-${section}`}
                  className={`game-section-tab game-section-tab--${section}`}
                  aria-controls={`game-section-panel-${section}`}
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  disabled={activatingItemId !== null}
                  onClick={() => selectSection(section)}
                  onKeyDown={(event) => handleSectionKeyDown(event, section)}
                  key={section}
                >
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          <section
            id="game-utility-drawer"
            className={`game-utility-drawer${
              utilityDrawerOpen ? " is-open" : ""
            }`}
            aria-labelledby="game-wheel-menu-toggle"
            aria-hidden={!utilityDrawerOpen}
            inert={!utilityDrawerOpen}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                closeUtilityDrawer();
              }
            }}
          >
            <div
              className="game-utility-wheel"
              role="group"
              aria-label="Table utilities"
            >
              <button
                type="button"
                className="game-utility-control"
                aria-pressed={musicMuted}
                aria-label={musicMuted ? "Unmute music" : "Mute music"}
                data-music-toggle
                onClick={onToggleMusic}
              >
                <span>Music</span>
                <strong>{musicMuted ? "Muted" : "On"}</strong>
              </button>
              <button
                type="button"
                className="game-utility-control"
                onClick={() => {
                  setUtilityDrawerOpen(false);
                  setUtilityLogOpen(false);
                  onOpenSettings();
                }}
              >
                <span>Settings</span>
              </button>
              <button
                type="button"
                className="game-utility-control"
                aria-expanded={utilityLogOpen}
                aria-controls="game-utility-log"
                onClick={() => setUtilityLogOpen(!utilityLogOpen)}
              >
                <span>{utilityLogOpen ? "Hide log" : "Log"}</span>
              </button>
            </div>

            <section
              id="game-utility-log"
              className="game-utility-log"
              aria-hidden={!utilityLogOpen}
              inert={!utilityLogOpen}
              hidden={!utilityLogOpen}
            >
              <PublicEventLog
                events={publicEvents}
                maxEntries={10}
                title="Log"
                showHeader={false}
              />
            </section>
          </section>
        </div>
      </header>

      <div className="game-menu-viewport">
        <div
          className={`game-menu-track game-menu-track--${activeSection}`}
        >
          <section
            className="game-menu-panel game-menu-panel--chamber"
            id="game-section-panel-chamber"
            role="tabpanel"
            aria-labelledby="game-section-tab-chamber"
            aria-hidden={activeSection !== "chamber"}
            inert={activeSection !== "chamber"}
            tabIndex={activeSection === "chamber" ? 0 : -1}
          >
            <div className="chamber-panel">
              <ChamberStatus
                cardsLeft={cardsLeft}
                loadedBullets={announcedBullets}
                loadedBlanks={announcedBlanks}
              />
            </div>
          </section>

          <section
            className="game-menu-panel game-menu-panel--action"
            id="game-section-panel-action"
            role="tabpanel"
            aria-labelledby="game-section-tab-action"
            aria-hidden={activeSection !== "action"}
            inert={activeSection !== "action"}
            tabIndex={activeSection === "action" ? 0 : -1}
          >
            <h1
              className="visually-hidden"
              ref={actionHeadingRef}
              tabIndex={-1}
            >
              {active.name}&apos;s turn
            </h1>

            <div
              className="action-dock turn-action-panel"
              role="group"
              aria-label="Aim and pull controls"
            >
              <TargetSelector
                activePlayerId={String(active.id)}
                otherPlayerId={String(opponent.id)}
                activePlayerName={active.name}
                otherPlayerName={opponent.name}
                selectedTargetId={
                  selectedTarget === null ? null : String(selectedTarget)
                }
                onSelectTarget={(playerId) =>
                  onSelectTarget(Number(playerId) === 0 ? 0 : 1)
                }
              />
              <button
                type="button"
                className="button button-primary trigger-button"
                disabled={!shotReady}
                onClick={onPullTrigger}
              >
                <strong
                  ref={triggerLabelRef}
                  className="trigger-button__label"
                  data-fit-text="player-name"
                >
                  {triggerLabel}
                </strong>
              </button>
            </div>
          </section>

          <section
            className="game-menu-panel game-menu-panel--items"
            id="game-section-panel-items"
            role="tabpanel"
            aria-labelledby="game-section-tab-items"
            aria-hidden={activeSection !== "items"}
            inert={activeSection !== "items"}
            tabIndex={activeSection === "items" ? 0 : -1}
          >
            <section
              className="game-section-card game-items-section"
              aria-busy={activatingItemId !== null}
            >
              <ItemHand
                items={activeItems}
                newlyDrawnItemIds={drawingItemIds}
                label={`${active.name}'s items`}
                showHeader={false}
                onUseItem={(item) => handleMenuItemUse(item.id)}
                canUseItem={(item) => canUseItem(item.id)}
                activatingItemId={activatingItemId}
              />
            </section>
          </section>
        </div>
      </div>
      </main>
      {pendingItem === null ? null : (
        <ItemUseConfirmModal
          item={pendingItem}
          confirmDisabled={!canUseItem(pendingItem.id)}
          onCancel={() => setPendingItem(null)}
          onConfirm={confirmMenuItemUse}
        />
      )}
    </>
  );
}
