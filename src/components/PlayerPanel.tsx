import { classNames } from "./classNames";
import type { PlayerPanelPlayer, StatusView } from "./componentTypes";
import { HealthDisplay } from "./HealthDisplay";
import { StatusBadge } from "./StatusBadge";
import { useAutoFitText } from "./useAutoFitText";

export interface PlayerPanelProps {
  readonly player?: PlayerPanelPlayer;
  readonly name?: string;
  readonly currentHealth?: number;
  readonly maxHealth?: number;
  readonly itemCount?: number;
  readonly statuses?: readonly StatusView[];
  readonly isActive?: boolean;
  readonly isOpponent?: boolean;
  readonly compact?: boolean;
  readonly className?: string;
}

export function PlayerPanel({
  player,
  name,
  currentHealth,
  maxHealth,
  itemCount,
  statuses,
  isActive = false,
  isOpponent = false,
  compact = false,
  className,
}: PlayerPanelProps) {
  const resolvedName = name ?? player?.name ?? "Player";
  const resolvedHealth =
    currentHealth ?? player?.currentHealth ?? player?.health ?? 0;
  const resolvedMaxHealth = maxHealth ?? player?.maxHealth ?? 4;
  const resolvedItemCount =
    itemCount ?? player?.itemCount ?? player?.items?.length;
  const resolvedStatuses = statuses ?? player?.statuses ?? [];
  const playerNameRef = useAutoFitText<HTMLHeadingElement>(resolvedName);

  return (
    <section
      className={classNames(
        "player-panel",
        isActive && "player-panel--active",
        isActive && "is-active",
        isOpponent && "player-panel--opponent",
        compact && "player-panel--compact",
        className,
      )}
      aria-label={`${resolvedName}'s status${isActive ? ", active player" : ""}`}
      data-player-id={player?.id}
      data-active={isActive ? "true" : "false"}
    >
      <header className="player-panel__header">
        <div className="player-panel__identity">
          <h2
            ref={playerNameRef}
            className="player-panel__name player-name"
            data-fit-text="player-name"
          >
            {resolvedName}
          </h2>
        </div>
        {resolvedItemCount === undefined ? null : (
          <span
            className="player-panel__item-count"
            aria-label={`${resolvedItemCount} item${resolvedItemCount === 1 ? "" : "s"}`}
          >
            <strong>{resolvedItemCount}</strong>{" "}
            <span aria-hidden="true">items</span>
          </span>
        )}
      </header>

      <HealthDisplay
        current={resolvedHealth}
        maximum={resolvedMaxHealth}
        label={`${resolvedName}'s health`}
        compact={compact}
      />

      {resolvedStatuses.length === 0 ? null : (
        <div
          className="player-panel__statuses status-list"
          aria-label="Status effects"
        >
          {resolvedStatuses.map((status, index) => (
            <StatusBadge
              key={status.id ?? `${status.label}-${index}`}
              {...status}
            />
          ))}
        </div>
      )}
    </section>
  );
}
