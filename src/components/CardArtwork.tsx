import { useEffect, useState } from "react";
import type { ImgHTMLAttributes } from "react";
import {
  getCardPresentation,
  normalizeCardKey,
} from "./cardCatalog";
import { classNames } from "./classNames";

export interface CardArtworkProps {
  readonly kind: string;
  readonly name?: string;
  readonly effect?: string;
  readonly assetSrc?: string;
  readonly alt?: string;
  readonly decorative?: boolean;
  readonly className?: string;
  readonly imageClassName?: string;
  readonly loading?: ImgHTMLAttributes<HTMLImageElement>["loading"];
}

export function CardArtwork({
  kind,
  name,
  effect,
  assetSrc,
  alt,
  decorative = false,
  className,
  imageClassName,
  loading = "lazy",
}: CardArtworkProps) {
  const presentation = getCardPresentation(kind, {
    ...(name === undefined ? {} : { name }),
    ...(effect === undefined ? {} : { effect }),
    ...(assetSrc === undefined ? {} : { assetSrc }),
  });
  const [imageFailed, setImageFailed] = useState(!presentation.assetSrc);

  useEffect(() => {
    setImageFailed(!presentation.assetSrc);
  }, [presentation.assetSrc]);

  const normalizedKind = normalizeCardKey(kind) ?? "unknown";
  const accessibleName = alt
    ?? `${presentation.name} card. ${presentation.effect}`;

  if (imageFailed) {
    return (
      <div
        className={classNames(
          "card-artwork",
          "card-artwork--fallback",
          `card-artwork--${normalizedKind}`,
          className,
        )}
        data-card-kind={normalizedKind}
        {...(decorative
          ? { "aria-hidden": true }
          : { role: "img", "aria-label": accessibleName })}
      >
        <span className="card-fallback">
          <span
            className="card-artwork__fallback-border"
            aria-hidden="true"
          />
          <span className="card-fallback-band" aria-hidden="true">
            The Chamber
          </span>
          <span
            className="card-artwork__fallback-mark card-fallback-symbol"
            aria-hidden="true"
          >
            {presentation.mark}
          </span>
          <strong className="card-artwork__fallback-name card-fallback-title">
            {presentation.name}
          </strong>
          <span
            className="card-artwork__fallback-rule"
            aria-hidden="true"
          />
          <span className="card-artwork__fallback-effect card-fallback-effect">
            {presentation.effect}
          </span>
        </span>
      </div>
    );
  }

  return (
    <div
      className={classNames(
        "card-artwork",
        "card-artwork--image",
        `card-artwork--${normalizedKind}`,
        className,
      )}
      data-card-kind={normalizedKind}
    >
      <img
        className={classNames("card-artwork__image", imageClassName)}
        src={presentation.assetSrc}
        alt={decorative ? "" : accessibleName}
        aria-hidden={decorative || undefined}
        loading={loading}
        decoding="async"
        draggable={false}
        onError={() => setImageFailed(true)}
      />
    </div>
  );
}
