import {
  useEffect,
  useLayoutEffect,
  useRef,
  type RefObject,
} from "react";

const useClientLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

export function calculateFittedFontSize(
  maximumFontSize: number,
  availableWidth: number,
  naturalWidth: number,
): number {
  if (
    !Number.isFinite(maximumFontSize)
    || maximumFontSize <= 0
    || !Number.isFinite(availableWidth)
    || availableWidth <= 0
    || !Number.isFinite(naturalWidth)
    || naturalWidth <= availableWidth
  ) {
    return maximumFontSize;
  }

  return Math.max(
    1,
    Math.min(
      maximumFontSize,
      maximumFontSize * (availableWidth / naturalWidth) * 0.98,
    ),
  );
}

export function useAutoFitText<ElementType extends HTMLElement>(
  text: string,
): RefObject<ElementType | null> {
  const elementRef = useRef<ElementType>(null);

  useClientLayoutEffect(() => {
    const element = elementRef.current;
    const container = element?.parentElement;
    if (!element || !container) {
      return undefined;
    }

    let frameId: number | null = null;
    let stopped = false;

    const fitText = () => {
      element.style.removeProperty("font-size");
      element.dataset.fitState = "natural";

      const maximumFontSize = Number.parseFloat(
        window.getComputedStyle(element).fontSize,
      );
      const availableWidth = element.clientWidth;
      const naturalWidth = element.scrollWidth;
      if (
        !Number.isFinite(maximumFontSize)
        || availableWidth <= 0
        || naturalWidth <= availableWidth
      ) {
        return;
      }

      const fittedFontSize = calculateFittedFontSize(
        maximumFontSize,
        availableWidth,
        naturalWidth,
      );
      element.style.fontSize = `${fittedFontSize.toFixed(2)}px`;
      element.dataset.fitState = "shrunk";
    };

    const scheduleFit = () => {
      if (stopped) {
        return;
      }
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }
      frameId = requestAnimationFrame(() => {
        frameId = null;
        fitText();
      });
    };

    fitText();

    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(scheduleFit);
    observer?.observe(container);
    window.addEventListener("resize", scheduleFit);
    void document.fonts?.ready.then(scheduleFit);

    return () => {
      stopped = true;
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }
      observer?.disconnect();
      window.removeEventListener("resize", scheduleFit);
    };
  }, [text]);

  return elementRef;
}
