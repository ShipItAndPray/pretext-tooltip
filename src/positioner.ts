import { prepareWithSegments, layoutWithLines } from "@chenglou/pretext";
import type { Placement, Padding, TooltipPosition } from "./types";

/**
 * Measure tooltip dimensions using Pretext (no DOM needed for the tooltip itself).
 * Returns the content width and height based on font metrics.
 */
export function measureTooltip(
  content: string,
  font: string,
  maxWidth: number,
  lineHeight: number,
  padding: Padding,
): { width: number; height: number } {
  if (!content) return { width: padding.x * 2, height: padding.y * 2 };

  const prepared = prepareWithSegments(content, font);
  const innerMaxWidth = maxWidth - padding.x * 2;
  const result = layoutWithLines(prepared, innerMaxWidth, lineHeight);

  const contentWidth = Math.ceil(
    Math.max(...result.lines.map((l) => l.width), 0),
  );
  const tooltipWidth = contentWidth + padding.x * 2;
  const tooltipHeight = result.lines.length * lineHeight + padding.y * 2;

  return { width: tooltipWidth, height: tooltipHeight };
}

/**
 * Try a specific placement and return the position if it fits within the viewport.
 * Returns null if the tooltip would overflow.
 */
function tryPlacement(
  placement: Exclude<Placement, "auto">,
  tooltipWidth: number,
  tooltipHeight: number,
  triggerRect: DOMRect,
  viewportWidth: number,
  viewportHeight: number,
  offset: number,
): { x: number; y: number } | null {
  let x: number;
  let y: number;

  switch (placement) {
    case "top":
      x = triggerRect.left + (triggerRect.width - tooltipWidth) / 2;
      y = triggerRect.top - tooltipHeight - offset;
      break;
    case "bottom":
      x = triggerRect.left + (triggerRect.width - tooltipWidth) / 2;
      y = triggerRect.bottom + offset;
      break;
    case "left":
      x = triggerRect.left - tooltipWidth - offset;
      y = triggerRect.top + (triggerRect.height - tooltipHeight) / 2;
      break;
    case "right":
      x = triggerRect.right + offset;
      y = triggerRect.top + (triggerRect.height - tooltipHeight) / 2;
      break;
  }

  // Clamp horizontal to viewport
  if (x < 0) x = 0;
  if (x + tooltipWidth > viewportWidth) x = viewportWidth - tooltipWidth;

  // Clamp vertical to viewport
  if (y < 0) y = 0;
  if (y + tooltipHeight > viewportHeight) y = viewportHeight - tooltipHeight;

  // Check if the tooltip fits without overlapping the trigger
  const fits = fitsWithoutOverlap(
    placement,
    x,
    y,
    tooltipWidth,
    tooltipHeight,
    triggerRect,
    offset,
  );

  return fits ? { x, y } : null;
}

/**
 * Verify the tooltip does not overlap the trigger after clamping.
 */
function fitsWithoutOverlap(
  placement: Exclude<Placement, "auto">,
  x: number,
  y: number,
  tooltipWidth: number,
  tooltipHeight: number,
  triggerRect: DOMRect,
  offset: number,
): boolean {
  switch (placement) {
    case "top":
      return y + tooltipHeight + offset <= triggerRect.top;
    case "bottom":
      return y >= triggerRect.bottom + offset;
    case "left":
      return x + tooltipWidth + offset <= triggerRect.left;
    case "right":
      return x >= triggerRect.right + offset;
  }
}

/** Placement priority for auto mode: top -> bottom -> right -> left */
const AUTO_ORDER: Exclude<Placement, "auto">[] = [
  "top",
  "bottom",
  "right",
  "left",
];

/**
 * Calculate the exact tooltip position before any DOM rendering.
 *
 * The tooltip's own dimensions come from Pretext (pure JS text measurement).
 * Only the trigger element's bounding rect is a DOM measurement.
 * This means the tooltip appears at the correct position on the very first frame.
 */
export function calculateTooltipPosition(
  content: string,
  font: string,
  maxWidth: number,
  lineHeight: number,
  padding: Padding,
  triggerRect: DOMRect,
  viewportWidth: number,
  viewportHeight: number,
  placement: Placement,
  offset: number,
): TooltipPosition {
  const { width: tooltipWidth, height: tooltipHeight } = measureTooltip(
    content,
    font,
    maxWidth,
    lineHeight,
    padding,
  );

  if (placement !== "auto") {
    const pos = tryPlacement(
      placement,
      tooltipWidth,
      tooltipHeight,
      triggerRect,
      viewportWidth,
      viewportHeight,
      offset,
    );

    if (pos) {
      return {
        ...pos,
        width: tooltipWidth,
        height: tooltipHeight,
        actualPlacement: placement,
      };
    }

    // Preferred placement doesn't fit -- fall through to auto
  }

  // Auto: try each placement in priority order
  for (const candidate of AUTO_ORDER) {
    const pos = tryPlacement(
      candidate,
      tooltipWidth,
      tooltipHeight,
      triggerRect,
      viewportWidth,
      viewportHeight,
      offset,
    );
    if (pos) {
      return {
        ...pos,
        width: tooltipWidth,
        height: tooltipHeight,
        actualPlacement: candidate,
      };
    }
  }

  // Nothing fits perfectly -- fallback to bottom with clamping
  let x = triggerRect.left + (triggerRect.width - tooltipWidth) / 2;
  let y = triggerRect.bottom + offset;
  if (x < 0) x = 0;
  if (x + tooltipWidth > viewportWidth) x = viewportWidth - tooltipWidth;
  if (y + tooltipHeight > viewportHeight) y = viewportHeight - tooltipHeight;

  return {
    x,
    y,
    width: tooltipWidth,
    height: tooltipHeight,
    actualPlacement: "bottom",
  };
}
