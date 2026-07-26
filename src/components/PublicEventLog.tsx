import { useId } from "react";
import { classNames } from "./classNames";
import type {
  PublicEventEntry,
  PublicEventView,
} from "./componentTypes";

export interface PublicEventLogProps {
  readonly events: readonly PublicEventEntry[];
  readonly maxEntries?: number;
  readonly title?: string;
  readonly showHeader?: boolean;
  readonly emptyMessage?: string;
  readonly className?: string;
}

function getEventMessage(event: PublicEventEntry): string {
  if (typeof event === "string") {
    return event;
  }

  return event.message ?? event.text ?? "";
}

function getEventKey(
  event: PublicEventEntry,
  sourceIndex: number,
): string | number {
  if (typeof event === "string") {
    return `${sourceIndex}-${event}`;
  }

  return event.id ?? `${sourceIndex}-${getEventMessage(event)}`;
}

function getTimestamp(event: PublicEventEntry): string | undefined {
  return typeof event === "string" ? undefined : event.timestamp;
}

export function PublicEventLog({
  events,
  maxEntries = 8,
  title = "Public event log",
  showHeader = true,
  emptyMessage = "The table is quiet.",
  className,
}: PublicEventLogProps) {
  const titleId = useId();
  const startIndex = Math.max(0, events.length - Math.max(1, maxEntries));
  const visibleEvents = events
    .slice(startIndex)
    .map((event, index) => ({
      event,
      sourceIndex: startIndex + index,
      message: getEventMessage(event),
    }))
    .filter(({ message }) => message.trim().length > 0);

  return (
    <section
      className={classNames("public-event-log-widget", className)}
      aria-labelledby={showHeader ? titleId : undefined}
      aria-label={showHeader ? undefined : title}
    >
      {showHeader ? (
        <header className="public-event-log__header">
          <h2 id={titleId} className="public-event-log__title">
            {title}
          </h2>
        </header>
      ) : null}

      {visibleEvents.length === 0 ? (
        <p className="public-event-log__empty">{emptyMessage}</p>
      ) : (
        <ol
          className="public-event-log public-event-log__entries"
          aria-live="polite"
          aria-relevant="additions text"
        >
          {visibleEvents.map(({ event, sourceIndex, message }, index) => {
            const timestamp = getTimestamp(event);
            return (
              <li
                className={classNames(
                  "public-event-log__entry",
                  index === visibleEvents.length - 1
                    && "public-event-log__entry--latest",
                )}
                key={getEventKey(event, sourceIndex)}
              >
                <span className="public-event-log__marker" aria-hidden="true" />
                <span className="public-event-log__message">{message}</span>
                {timestamp === undefined ? null : (
                  <time className="public-event-log__time">{timestamp}</time>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export type { PublicEventView };
