import { useState, useCallback, useRef } from "react";
import { calculateTooltipPosition } from "./positioner";
import { useTooltipConfig } from "./TooltipProvider";
import type { TooltipPosition, UseTooltipOptions, UseTooltipReturn } from "./types";

/**
 * Hook for imperative tooltip control.
 *
 * Call `show(triggerRect)` with the trigger element's bounding rect
 * to compute the tooltip position. Call `hide()` to dismiss.
 */
export function useTooltip(options: UseTooltipOptions): UseTooltipReturn {
  const config = useTooltipConfig();
  const [position, setPosition] = useState<TooltipPosition | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const font = options.font ?? config.font;
  const maxWidth = options.maxWidth ?? config.maxWidth;
  const lineHeight = options.lineHeight ?? config.lineHeight;
  const padding = options.padding ?? config.padding;
  const offset = options.offset ?? config.offset;
  const delay = options.delay ?? config.delay;
  const placement = options.placement ?? "auto";

  const show = useCallback(
    (triggerRect: DOMRect) => {
      if (timerRef.current) clearTimeout(timerRef.current);

      timerRef.current = setTimeout(() => {
        const pos = calculateTooltipPosition(
          options.content,
          font,
          maxWidth,
          lineHeight,
          padding,
          triggerRect,
          window.innerWidth,
          window.innerHeight,
          placement,
          offset,
        );
        setPosition(pos);
        setIsVisible(true);
      }, delay);
    },
    [options.content, font, maxWidth, lineHeight, padding, offset, delay, placement],
  );

  const hide = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsVisible(false);
    setPosition(null);
  }, []);

  return { show, hide, isVisible, position };
}
