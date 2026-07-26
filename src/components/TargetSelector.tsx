import { classNames } from "./classNames";
import { useAutoFitText } from "./useAutoFitText";

export interface TargetSelectorProps<PlayerId extends string | number = string | number> {
  readonly activePlayerId: PlayerId;
  readonly otherPlayerId: PlayerId;
  readonly activePlayerName: string;
  readonly otherPlayerName: string;
  readonly selectedTargetId?: PlayerId | "self" | "opponent" | null;
  readonly onSelectTarget: (playerId: PlayerId) => void;
  readonly disabled?: boolean;
  readonly className?: string;
}

export function TargetSelector<PlayerId extends string | number>({
  activePlayerId,
  otherPlayerId,
  activePlayerName,
  otherPlayerName,
  selectedTargetId = null,
  onSelectTarget,
  disabled = false,
  className,
}: TargetSelectorProps<PlayerId>) {
  const activeNameRef = useAutoFitText<HTMLElement>(activePlayerName);
  const opponentNameRef = useAutoFitText<HTMLElement>(otherPlayerName);
  const selfSelected =
    selectedTargetId === activePlayerId || selectedTargetId === "self";
  const opponentSelected =
    selectedTargetId === otherPlayerId || selectedTargetId === "opponent";

  return (
    <fieldset
      className={classNames("target-selector-fieldset", className)}
      disabled={disabled}
    >
      <legend className="target-selector__legend">Choose a target</legend>
      <div className="target-selector target-selector__options">
        <button
          type="button"
          className={classNames(
            "target-selector__option",
            "target-button",
            "target-selector__option--self",
            selfSelected && "target-selector__option--selected",
            selfSelected && "is-selected",
          )}
          aria-pressed={selfSelected}
          disabled={disabled}
          onClick={() => onSelectTarget(activePlayerId)}
        >
          <span className="target-selector__option-kicker">Yourself</span>
          <strong
            ref={activeNameRef}
            className="target-selector__option-name"
            data-fit-text="player-name"
          >
            {activePlayerName}
          </strong>
          {selfSelected ? (
            <span className="target-selector__selection-text">Selected</span>
          ) : null}
        </button>

        <button
          type="button"
          className={classNames(
            "target-selector__option",
            "target-button",
            "target-selector__option--opponent",
            opponentSelected && "target-selector__option--selected",
            opponentSelected && "is-selected",
          )}
          aria-pressed={opponentSelected}
          disabled={disabled}
          onClick={() => onSelectTarget(otherPlayerId)}
        >
          <span className="target-selector__option-kicker">
            Opponent
          </span>
          <strong
            ref={opponentNameRef}
            className="target-selector__option-name"
            data-fit-text="player-name"
          >
            {otherPlayerName}
          </strong>
          {opponentSelected ? (
            <span className="target-selector__selection-text">Selected</span>
          ) : null}
        </button>
      </div>
    </fieldset>
  );
}
