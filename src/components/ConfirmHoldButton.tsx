import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import type {
  ButtonHTMLAttributes,
  CSSProperties,
  KeyboardEvent,
  MouseEvent,
  PointerEvent,
  ReactNode,
} from "react";
import { classNames } from "./classNames";

type NativeButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  | "children"
  | "onClick"
  | "onPointerDown"
  | "onPointerUp"
  | "onPointerCancel"
  | "onLostPointerCapture"
  | "onContextMenu"
  | "onKeyDown"
  | "onKeyUp"
  | "onBlur"
>;

export interface ConfirmHoldButtonProps extends NativeButtonProps {
  readonly children: ReactNode;
  readonly onConfirm: () => void;
  readonly holdMs?: number;
  readonly holdingLabel?: ReactNode;
  readonly completedLabel?: ReactNode;
  readonly instruction?: string;
}

export function ConfirmHoldButton({
  children,
  onConfirm,
  holdMs = 1000,
  holdingLabel = "Keep holding…",
  completedLabel = "Confirmed",
  instruction,
  disabled = false,
  className,
  style,
  type = "button",
  "aria-describedby": describedBy,
  ...buttonProps
}: ConfirmHoldButtonProps) {
  const instructionId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);
  const startedAtRef = useRef(0);
  const holdingRef = useRef(false);
  const confirmedRef = useRef(false);
  const onConfirmRef = useRef(onConfirm);
  const [isHolding, setIsHolding] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [progress, setProgress] = useState(0);
  const duration = Math.max(400, Math.floor(holdMs));
  const durationSeconds = Math.round(duration / 100) / 10;
  const instructionText =
    instruction
    ?? `Press and hold for about ${durationSeconds} second${durationSeconds === 1 ? "" : "s"} to confirm.`;

  useEffect(() => {
    onConfirmRef.current = onConfirm;
  }, [onConfirm]);

  useEffect(() => {
    const button = buttonRef.current;
    if (button === null || disabled) {
      return;
    }

    const preventNativeLongPress = (event: globalThis.TouchEvent) => {
      event.preventDefault();
    };
    button.addEventListener("touchstart", preventNativeLongPress, {
      passive: false,
    });

    return () => {
      button.removeEventListener("touchstart", preventNativeLongPress);
    };
  }, [disabled]);

  const clearScheduledWork = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const resetHold = useCallback(() => {
    clearScheduledWork();
    holdingRef.current = false;
    confirmedRef.current = false;
    setIsHolding(false);
    setIsComplete(false);
    setProgress(0);
  }, [clearScheduledWork]);

  const completeHold = useCallback(() => {
    if (!holdingRef.current || confirmedRef.current) {
      return;
    }

    clearScheduledWork();
    holdingRef.current = false;
    confirmedRef.current = true;
    setProgress(1);
    setIsHolding(false);
    setIsComplete(true);
    onConfirmRef.current();
  }, [clearScheduledWork]);

  const startHold = useCallback(() => {
    if (disabled || holdingRef.current || confirmedRef.current) {
      return;
    }

    clearScheduledWork();
    holdingRef.current = true;
    confirmedRef.current = false;
    startedAtRef.current = performance.now();
    setIsHolding(true);
    setIsComplete(false);
    setProgress(0);

    intervalRef.current = window.setInterval(() => {
      const elapsed = performance.now() - startedAtRef.current;
      setProgress(Math.min(0.99, elapsed / duration));
    }, 25);
    timerRef.current = window.setTimeout(completeHold, duration);
  }, [clearScheduledWork, completeHold, disabled, duration]);

  const releaseHold = useCallback(() => {
    if (confirmedRef.current) {
      clearScheduledWork();
      holdingRef.current = false;
      // Leave completion visible until the parent removes the curtain or a new
      // interaction begins.
      return;
    }
    resetHold();
  }, [clearScheduledWork, resetHold]);

  useEffect(() => {
    if (disabled) {
      resetHold();
    }
  }, [disabled, resetHold]);

  useEffect(
    () => () => {
      clearScheduledWork();
    },
    [clearScheduledWork],
  );

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || disabled) {
      return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    startHold();
  };

  const handlePointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    releaseHold();
  };

  const handlePointerCancel = (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    resetHold();
  };

  const handleContextMenu = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== " " && event.key !== "Enter") {
      return;
    }
    event.preventDefault();
    if (!event.repeat) {
      startHold();
    }
  };

  const handleKeyUp = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== " " && event.key !== "Enter") {
      return;
    }
    event.preventDefault();
    releaseHold();
  };

  const buttonStyle = {
    ...style,
    "--hold-progress": `${(progress * 100).toFixed(1)}%`,
    touchAction: "none",
    WebkitTouchCallout: "none",
    WebkitUserSelect: "none",
    userSelect: "none",
  } as CSSProperties;
  const state = isComplete ? "complete" : isHolding ? "holding" : "idle";
  const combinedDescription = [describedBy, instructionId]
    .filter((value): value is string => value !== undefined && value.length > 0)
    .join(" ");

  return (
    <>
      <button
        {...buttonProps}
        ref={buttonRef}
        type={type}
        disabled={disabled}
        className={classNames(
          "confirm-hold-button",
          isHolding && "confirm-hold-button--holding",
          isComplete && "confirm-hold-button--complete",
          className,
        )}
        style={buttonStyle}
        data-hold-state={state}
        data-holding={isHolding ? "true" : "false"}
        data-hold-duration={duration}
        aria-describedby={combinedDescription}
        onClick={(event) => event.preventDefault()}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onLostPointerCapture={releaseHold}
        onContextMenu={handleContextMenu}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        onBlur={resetHold}
      >
        <span className="confirm-hold-button__label">
          {isComplete ? completedLabel : isHolding ? holdingLabel : children}
        </span>
        <span className="confirm-hold-button__track" aria-hidden="true">
          <span className="confirm-hold-button__progress" />
        </span>
        <span className="confirm-hold-button__percent" aria-hidden="true">
          {isHolding ? `${Math.round(progress * 100)}%` : null}
        </span>
      </button>
      <span
        id={instructionId}
        className="confirm-hold-button__instruction visually-hidden"
      >
        {instructionText}
      </span>
    </>
  );
}
