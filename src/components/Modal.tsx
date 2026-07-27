import {
  useEffect,
  useId,
  useRef,
} from "react";
import type {
  CSSProperties,
  KeyboardEvent,
  MouseEvent,
  ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { classNames } from "./classNames";

const OPAQUE_OVERLAY_STYLE: CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 1000,
  overflowY: "auto",
  background: "var(--bg, #090807)",
  color: "var(--text, #eee4ce)",
};

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

export interface ModalProps {
  readonly title: ReactNode;
  readonly titleVisuallyHidden?: boolean;
  readonly children: ReactNode;
  readonly eyebrow?: ReactNode;
  readonly description?: ReactNode;
  readonly footer?: ReactNode;
  readonly onClose?: () => void;
  readonly dismissible?: boolean;
  readonly closeOnBackdrop?: boolean;
  readonly closeOnEscape?: boolean;
  readonly showCloseButton?: boolean;
  readonly closeLabel?: string;
  readonly variant?: "standard" | "private" | "instructions" | "settings";
  readonly className?: string;
  readonly panelClassName?: string;
}

export function Modal({
  title,
  titleVisuallyHidden = false,
  children,
  eyebrow,
  description,
  footer,
  onClose,
  dismissible,
  closeOnBackdrop = false,
  closeOnEscape = false,
  showCloseButton = false,
  closeLabel = "Close dialog",
  variant = "standard",
  className,
  panelClassName,
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const canDismiss = dismissible ?? onClose !== undefined;

  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const firstFocusable =
      dialogRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    (firstFocusable ?? dialogRef.current)?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, []);

  const requestClose = () => {
    if (canDismiss) {
      onClose?.();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (
      event.key === "Escape"
      && canDismiss
      && closeOnEscape
      && onClose !== undefined
    ) {
      event.preventDefault();
      onClose();
      return;
    }

    if (event.key !== "Tab" || dialogRef.current === null) {
      return;
    }

    const focusable = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    );
    if (focusable.length === 0) {
      event.preventDefault();
      dialogRef.current.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (first === undefined || last === undefined) {
      return;
    }

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const handleOverlayMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (
      closeOnBackdrop
      && canDismiss
      && event.target === event.currentTarget
    ) {
      requestClose();
    }
  };

  const modal = (
    <div
      className={classNames(
        "modal",
        "modal--opaque",
        "modal-layer",
        variant === "private" && "private-overlay",
        `modal--${variant}`,
        className,
      )}
      style={OPAQUE_OVERLAY_STYLE}
      onMouseDown={handleOverlayMouseDown}
    >
      <div
        ref={dialogRef}
        className={classNames(
          "modal__panel",
          "modal-sheet",
          variant === "private" && "private-content",
          panelClassName,
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description === undefined ? undefined : descriptionId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <header className="modal__header">
          {eyebrow === undefined ? null : (
            <div className="modal__eyebrow">{eyebrow}</div>
          )}
          <h2
            className={classNames(
              "modal__title",
              titleVisuallyHidden && "visually-hidden",
            )}
            id={titleId}
          >
            {title}
          </h2>
          {description === undefined ? null : (
            <div className="modal__description" id={descriptionId}>
              {description}
            </div>
          )}
          {showCloseButton && canDismiss && onClose !== undefined ? (
            <button
              type="button"
              className="modal__close modal-close"
              onClick={requestClose}
              aria-label={closeLabel}
            >
              <span aria-hidden="true">Close</span>
            </button>
          ) : null}
        </header>
        <div className="modal__body modal-scroll">{children}</div>
        {footer === undefined ? null : (
          <footer className="modal__footer">{footer}</footer>
        )}
      </div>
    </div>
  );

  return typeof document === "undefined"
    ? modal
    : createPortal(modal, document.body);
}
