import type { ReactElement } from "react";

export type Placement = "top" | "bottom" | "left" | "right" | "auto";

export interface Padding {
  x: number;
  y: number;
}

export interface TooltipPosition {
  x: number;
  y: number;
  width: number;
  height: number;
  actualPlacement: Placement;
}

export interface TooltipProps {
  /** Text content shown inside the tooltip */
  content: string;
  /** Preferred placement relative to trigger element */
  placement?: Placement;
  /** CSS font shorthand used for text measurement */
  font?: string;
  /** Maximum width in pixels before text wraps */
  maxWidth?: number;
  /** Line height in pixels */
  lineHeight?: number;
  /** Inner padding of the tooltip */
  padding?: Padding;
  /** Gap between trigger and tooltip in pixels */
  offset?: number;
  /** Delay before showing in milliseconds */
  delay?: number;
  /** The trigger element */
  children: ReactElement;
  /** Optional CSS class for the tooltip element */
  className?: string;
}

export interface TooltipProviderProps {
  /** Default font for all tooltips in this tree */
  font?: string;
  /** Default max width */
  maxWidth?: number;
  /** Default line height */
  lineHeight?: number;
  /** Default padding */
  padding?: Padding;
  /** Default offset */
  offset?: number;
  /** Default delay */
  delay?: number;
  children: React.ReactNode;
}

export interface TooltipConfig {
  font: string;
  maxWidth: number;
  lineHeight: number;
  padding: Padding;
  offset: number;
  delay: number;
}

export interface UseTooltipOptions {
  content: string;
  placement?: Placement;
  font?: string;
  maxWidth?: number;
  lineHeight?: number;
  padding?: Padding;
  offset?: number;
  delay?: number;
}

export interface UseTooltipReturn {
  show: (triggerRect: DOMRect) => void;
  hide: () => void;
  isVisible: boolean;
  position: TooltipPosition | null;
}
