import { describe, it, expect, vi, beforeEach } from "vitest";
import { calculateTooltipPosition, measureTooltip } from "../src/positioner";

// Mock @chenglou/pretext so tests run without canvas/font metrics
vi.mock("@chenglou/pretext", () => ({
  prepareWithSegments: (_text: string, _font: string) => ({
    segments: [_text],
  }),
  layoutWithLines: (
    _prepared: unknown,
    maxWidth: number,
    lineHeight: number,
  ) => {
    // Simulate: each character is 8px wide, wrap at maxWidth
    const text = (_prepared as { segments: string[] }).segments[0];
    const charWidth = 8;
    const charsPerLine = Math.floor(maxWidth / charWidth) || 1;
    const lineCount = Math.ceil(text.length / charsPerLine);
    const lines = [];
    for (let i = 0; i < lineCount; i++) {
      const segment = text.slice(i * charsPerLine, (i + 1) * charsPerLine);
      lines.push({
        text: segment,
        width: segment.length * charWidth,
        start: { segmentIndex: 0, graphemeIndex: i * charsPerLine },
        end: {
          segmentIndex: 0,
          graphemeIndex: Math.min((i + 1) * charsPerLine, text.length),
        },
      });
    }
    return {
      lineCount,
      height: lineCount * lineHeight,
      lines,
    };
  },
}));

const DEFAULT_PADDING = { x: 10, y: 6 };
const FONT = "13px Inter";
const MAX_WIDTH = 250;
const LINE_HEIGHT = 18;
const OFFSET = 8;
const VIEWPORT_W = 1024;
const VIEWPORT_H = 768;

function makeTriggerRect(
  left: number,
  top: number,
  width: number,
  height: number,
): DOMRect {
  return {
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
    x: left,
    y: top,
    toJSON: () => ({}),
  };
}

describe("measureTooltip", () => {
  it("returns padding-only dimensions for empty content", () => {
    const result = measureTooltip("", FONT, MAX_WIDTH, LINE_HEIGHT, DEFAULT_PADDING);
    expect(result.width).toBe(20); // padding.x * 2
    expect(result.height).toBe(12); // padding.y * 2
  });

  it("measures single-line text correctly", () => {
    // "Hello" = 5 chars * 8px = 40px content width
    const result = measureTooltip("Hello", FONT, MAX_WIDTH, LINE_HEIGHT, DEFAULT_PADDING);
    expect(result.width).toBe(40 + 20); // content + padding
    expect(result.height).toBe(18 + 12); // 1 line * lineHeight + padding
  });

  it("wraps long text to multiple lines", () => {
    // maxWidth=250, inner=230, 230/8=28 chars per line
    // "a".repeat(60) => 60 chars => ceil(60/28) = 3 lines
    const result = measureTooltip(
      "a".repeat(60),
      FONT,
      MAX_WIDTH,
      LINE_HEIGHT,
      DEFAULT_PADDING,
    );
    expect(result.height).toBe(3 * 18 + 12); // 3 lines
  });
});

describe("calculateTooltipPosition", () => {
  // Trigger centered in the viewport
  const centerTrigger = makeTriggerRect(480, 350, 64, 32);

  it("places tooltip on top", () => {
    const pos = calculateTooltipPosition(
      "Hello",
      FONT,
      MAX_WIDTH,
      LINE_HEIGHT,
      DEFAULT_PADDING,
      centerTrigger,
      VIEWPORT_W,
      VIEWPORT_H,
      "top",
      OFFSET,
    );
    expect(pos.actualPlacement).toBe("top");
    // Tooltip bottom edge should be offset pixels above trigger top
    expect(pos.y + pos.height + OFFSET).toBeLessThanOrEqual(centerTrigger.top);
  });

  it("places tooltip on bottom", () => {
    const pos = calculateTooltipPosition(
      "Hello",
      FONT,
      MAX_WIDTH,
      LINE_HEIGHT,
      DEFAULT_PADDING,
      centerTrigger,
      VIEWPORT_W,
      VIEWPORT_H,
      "bottom",
      OFFSET,
    );
    expect(pos.actualPlacement).toBe("bottom");
    expect(pos.y).toBeGreaterThanOrEqual(centerTrigger.bottom + OFFSET);
  });

  it("places tooltip on left", () => {
    const pos = calculateTooltipPosition(
      "Hello",
      FONT,
      MAX_WIDTH,
      LINE_HEIGHT,
      DEFAULT_PADDING,
      centerTrigger,
      VIEWPORT_W,
      VIEWPORT_H,
      "left",
      OFFSET,
    );
    expect(pos.actualPlacement).toBe("left");
    expect(pos.x + pos.width + OFFSET).toBeLessThanOrEqual(centerTrigger.left);
  });

  it("places tooltip on right", () => {
    const pos = calculateTooltipPosition(
      "Hello",
      FONT,
      MAX_WIDTH,
      LINE_HEIGHT,
      DEFAULT_PADDING,
      centerTrigger,
      VIEWPORT_W,
      VIEWPORT_H,
      "right",
      OFFSET,
    );
    expect(pos.actualPlacement).toBe("right");
    expect(pos.x).toBeGreaterThanOrEqual(centerTrigger.right + OFFSET);
  });

  it("auto-flips from top to bottom when trigger is near top edge", () => {
    const topEdgeTrigger = makeTriggerRect(480, 10, 64, 32);
    const pos = calculateTooltipPosition(
      "Hello",
      FONT,
      MAX_WIDTH,
      LINE_HEIGHT,
      DEFAULT_PADDING,
      topEdgeTrigger,
      VIEWPORT_W,
      VIEWPORT_H,
      "auto",
      OFFSET,
    );
    // Top won't fit (y would be negative), auto should pick bottom
    expect(pos.actualPlacement).toBe("bottom");
    expect(pos.y).toBeGreaterThanOrEqual(topEdgeTrigger.bottom + OFFSET);
  });

  it("auto-flips from bottom when trigger is near bottom edge", () => {
    const bottomEdgeTrigger = makeTriggerRect(480, 730, 64, 32);
    const pos = calculateTooltipPosition(
      "Hello",
      FONT,
      MAX_WIDTH,
      LINE_HEIGHT,
      DEFAULT_PADDING,
      bottomEdgeTrigger,
      VIEWPORT_W,
      VIEWPORT_H,
      "auto",
      OFFSET,
    );
    // Top should fit; bottom won't
    expect(pos.actualPlacement).toBe("top");
  });

  it("auto-flips to right when trigger is near left edge", () => {
    const leftEdgeTrigger = makeTriggerRect(0, 350, 20, 32);
    const pos = calculateTooltipPosition(
      "Hello",
      FONT,
      MAX_WIDTH,
      LINE_HEIGHT,
      DEFAULT_PADDING,
      leftEdgeTrigger,
      VIEWPORT_W,
      VIEWPORT_H,
      "left",
      OFFSET,
    );
    // left doesn't fit, should auto-flip
    expect(pos.actualPlacement).not.toBe("left");
  });

  it("auto-flips to left when trigger is near right edge", () => {
    const rightEdgeTrigger = makeTriggerRect(990, 350, 34, 32);
    const pos = calculateTooltipPosition(
      "Hello",
      FONT,
      MAX_WIDTH,
      LINE_HEIGHT,
      DEFAULT_PADDING,
      rightEdgeTrigger,
      VIEWPORT_W,
      VIEWPORT_H,
      "right",
      OFFSET,
    );
    // right doesn't fit, should auto-flip
    expect(pos.actualPlacement).not.toBe("right");
  });

  it("centers tooltip horizontally on trigger for top/bottom", () => {
    const pos = calculateTooltipPosition(
      "Hello",
      FONT,
      MAX_WIDTH,
      LINE_HEIGHT,
      DEFAULT_PADDING,
      centerTrigger,
      VIEWPORT_W,
      VIEWPORT_H,
      "top",
      OFFSET,
    );
    const tooltipCenter = pos.x + pos.width / 2;
    const triggerCenter = centerTrigger.left + centerTrigger.width / 2;
    expect(Math.abs(tooltipCenter - triggerCenter)).toBeLessThan(1);
  });

  it("centers tooltip vertically on trigger for left/right", () => {
    const pos = calculateTooltipPosition(
      "Hello",
      FONT,
      MAX_WIDTH,
      LINE_HEIGHT,
      DEFAULT_PADDING,
      centerTrigger,
      VIEWPORT_W,
      VIEWPORT_H,
      "right",
      OFFSET,
    );
    const tooltipMiddle = pos.y + pos.height / 2;
    const triggerMiddle = centerTrigger.top + centerTrigger.height / 2;
    expect(Math.abs(tooltipMiddle - triggerMiddle)).toBeLessThan(1);
  });

  it("clamps tooltip within viewport when it would overflow horizontally", () => {
    // Trigger at far right edge
    const edgeTrigger = makeTriggerRect(1000, 350, 24, 32);
    const pos = calculateTooltipPosition(
      "Hello",
      FONT,
      MAX_WIDTH,
      LINE_HEIGHT,
      DEFAULT_PADDING,
      edgeTrigger,
      VIEWPORT_W,
      VIEWPORT_H,
      "bottom",
      OFFSET,
    );
    expect(pos.x).toBeGreaterThanOrEqual(0);
    expect(pos.x + pos.width).toBeLessThanOrEqual(VIEWPORT_W);
  });

  it("returns width and height matching measureTooltip", () => {
    const measured = measureTooltip("Hello", FONT, MAX_WIDTH, LINE_HEIGHT, DEFAULT_PADDING);
    const pos = calculateTooltipPosition(
      "Hello",
      FONT,
      MAX_WIDTH,
      LINE_HEIGHT,
      DEFAULT_PADDING,
      centerTrigger,
      VIEWPORT_W,
      VIEWPORT_H,
      "top",
      OFFSET,
    );
    expect(pos.width).toBe(measured.width);
    expect(pos.height).toBe(measured.height);
  });

  it("handles fallback when no placement fits", () => {
    // Tiny viewport where nothing fits cleanly
    const tinyViewport = 40;
    const trigger = makeTriggerRect(10, 10, 20, 20);
    const pos = calculateTooltipPosition(
      "Hello world this is a long tooltip",
      FONT,
      MAX_WIDTH,
      LINE_HEIGHT,
      DEFAULT_PADDING,
      trigger,
      tinyViewport,
      tinyViewport,
      "auto",
      OFFSET,
    );
    // Should still return a position (fallback)
    expect(pos).toHaveProperty("x");
    expect(pos).toHaveProperty("y");
    expect(pos).toHaveProperty("width");
    expect(pos).toHaveProperty("height");
    expect(pos).toHaveProperty("actualPlacement");
  });
});
