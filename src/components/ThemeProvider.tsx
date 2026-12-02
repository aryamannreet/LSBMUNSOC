import type { CSSProperties, ReactNode } from "react";
import type { ThemeTokens } from "@/types/database";

interface ThemeProviderProps {
  theme?: Partial<ThemeTokens>;
  className?: string;
  children: ReactNode;
}

type ThemeVars = CSSProperties & Record<`--theme-${string}`, string>;

/**
 * Wraps a subtree and sets the palette CSS variables inline.
 * Nest providers to layer a page `theme_override` over an event theme.
 * Unset tokens inherit from the nearest ancestor (or :root defaults).
 */
export function ThemeProvider({ theme, className, children }: ThemeProviderProps) {
  const style: ThemeVars = {
    backgroundColor: "var(--theme-bg)",
    color: "var(--theme-text)",
  };

  if (theme?.primary_color) style["--theme-primary"] = theme.primary_color;
  if (theme?.accent_color) style["--theme-accent"] = theme.accent_color;
  if (theme?.bg_color) style["--theme-bg"] = theme.bg_color;
  if (theme?.text_color) style["--theme-text"] = theme.text_color;

  switch (theme?.border_style) {
    case "none":
      style["--theme-border"] = "transparent";
      break;
    case "solid":
      style["--theme-border"] = theme.text_color ?? "var(--theme-text)";
      break;
    case "hairline":
      style["--theme-border"] = "#E2E8F0";
      break;
  }

  return (
    <div className={className} style={style} data-border-style={theme?.border_style}>
      {children}
    </div>
  );
}
