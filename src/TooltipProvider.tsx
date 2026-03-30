import { createContext, useContext } from "react";
import type { TooltipConfig, TooltipProviderProps } from "./types";

export const DEFAULTS: TooltipConfig = {
  font: "13px Inter",
  maxWidth: 250,
  lineHeight: 18,
  padding: { x: 10, y: 6 },
  offset: 8,
  delay: 200,
};

const TooltipContext = createContext<TooltipConfig>(DEFAULTS);

/**
 * Provides default tooltip configuration to all descendant Tooltip components.
 */
export function TooltipProvider({ children, ...overrides }: TooltipProviderProps) {
  const parent = useContext(TooltipContext);

  const config: TooltipConfig = {
    font: overrides.font ?? parent.font,
    maxWidth: overrides.maxWidth ?? parent.maxWidth,
    lineHeight: overrides.lineHeight ?? parent.lineHeight,
    padding: overrides.padding ?? parent.padding,
    offset: overrides.offset ?? parent.offset,
    delay: overrides.delay ?? parent.delay,
  };

  return (
    <TooltipContext.Provider value={config}>{children}</TooltipContext.Provider>
  );
}

export function useTooltipConfig(): TooltipConfig {
  return useContext(TooltipContext);
}
