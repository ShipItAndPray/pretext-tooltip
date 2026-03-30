import {
  cloneElement,
  useCallback,
  useRef,
  useState,
  useEffect,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import { calculateTooltipPosition } from "./positioner";
import { useTooltipConfig } from "./TooltipProvider";
import type { TooltipProps, TooltipPosition } from "./types";

const BASE_STYLE: CSSProperties = {
  position: "fixed",
  zIndex: 999999,
  pointerEvents: "none",
  boxSizing: "border-box",
  backgroundColor: "#1a1a1a",
  color: "#f5f5f5",
  borderRadius: 6,
  fontSize: 13,
  lineHeight: "18px",
  whiteSpace: "pre-wrap",
  wordBreak: "break-word",
};

/**
 * Zero-flash tooltip component.
 *
 * Wraps a single trigger element. On hover, it computes the tooltip's exact
 * dimensions via @chenglou/pretext (no DOM measurement for the tooltip itself),
 * then renders it at the correct position on the very first frame.
 */
export function Tooltip({
  content,
  placement: placementProp,
  font: fontProp,
  maxWidth: maxWidthProp,
  lineHeight: lineHeightProp,
  padding: paddingProp,
  offset: offsetProp,
  delay: delayProp,
  children,
  className,
}: TooltipProps) {
  const config = useTooltipConfig();
  const font = fontProp ?? config.font;
  const maxWidth = maxWidthProp ?? config.maxWidth;
  const lineHeight = lineHeightProp ?? config.lineHeight;
  const padding = paddingProp ?? config.padding;
  const offset = offsetProp ?? config.offset;
  const delay = delayProp ?? config.delay;
  const placement = placementProp ?? "auto";

  const triggerRef = useRef<HTMLElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [position, setPosition] = useState<TooltipPosition | null>(null);

  const show = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(() => {
      const el = triggerRef.current;
      if (!el) return;

      const triggerRect = el.getBoundingClientRect();
      const pos = calculateTooltipPosition(
        content,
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
    }, delay);
  }, [content, font, maxWidth, lineHeight, padding, offset, delay, placement]);

  const hide = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setPosition(null);
  }, []);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const childProps: any = {
    ref: (node: HTMLElement | null) => {
      triggerRef.current = node;
      const childRef = (children as any).ref;
      if (typeof childRef === "function") childRef(node);
      else if (childRef && typeof childRef === "object") childRef.current = node;
    },
    onMouseEnter: (e: React.MouseEvent) => {
      show();
      (children.props as any).onMouseEnter?.(e);
    },
    onMouseLeave: (e: React.MouseEvent) => {
      hide();
      (children.props as any).onMouseLeave?.(e);
    },
    onFocus: (e: React.FocusEvent) => {
      show();
      (children.props as any).onFocus?.(e);
    },
    onBlur: (e: React.FocusEvent) => {
      hide();
      (children.props as any).onBlur?.(e);
    },
  };

  const trigger = cloneElement(children, childProps);

  const tooltipStyle: CSSProperties = position
    ? {
        ...BASE_STYLE,
        left: position.x,
        top: position.y,
        width: position.width,
        height: position.height,
        paddingLeft: padding.x,
        paddingRight: padding.x,
        paddingTop: padding.y,
        paddingBottom: padding.y,
        fontFamily: font.replace(/^\d+px\s+/, ""),
      }
    : {};

  return (
    <>
      {trigger}
      {position &&
        createPortal(
          <div
            role="tooltip"
            className={className}
            style={tooltipStyle}
            data-placement={position.actualPlacement}
          >
            {content}
          </div>,
          document.body,
        )}
    </>
  );
}
