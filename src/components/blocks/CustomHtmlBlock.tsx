import DOMPurify from "dompurify";
import type { CustomHtmlCssBlock } from "@/types/database";
import { BlockSection } from "./shared";

/**
 * Editor-supplied HTML is sanitized with DOMPurify. Scripts, event handlers,
 * embeds, forms, inline `style` attributes and <style> tags are removed.
 */
function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: [
      "style",
      "form",
      "input",
      "textarea",
      "select",
      "button",
      "iframe",
      "object",
      "embed",
      "link",
      "meta",
      "base",
    ],
    FORBID_ATTR: ["style"],
  });
}

/**
 * DOMPurify does not process CSS, so stylesheets get a conservative filter:
 * comments and backslash escapes are stripped (defeating `u\72l(` tricks),
 * and anything that can fetch a URL or run script is neutralized. The result
 * is nested under a per-block scope class so it cannot restyle the site.
 */
function sanitizeCss(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\\/g, "")
    .replace(/[<>]/g, "")
    .replace(/@import[^;]*;?/gi, "")
    .replace(/@(font-face|namespace|charset)[^{;]*(\{[^}]*\})?;?/gi, "")
    .replace(/\b(url|image-set|image|src|cross-fade|element)\s*\(/gi, "blocked(")
    .replace(/expression\s*\(|javascript:|behavior\s*:|-moz-binding/gi, "blocked");
}

export function CustomHtmlBlock({ block }: { block: CustomHtmlCssBlock }) {
  const p = block.props;
  const layout = block.style?.layout ?? "1-col";
  const scope = `cb-${block.id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const html = sanitizeHtml(p.html);
  const css = p.css ? sanitizeCss(p.css).trim() : "";

  return (
    <BlockSection layout={layout} style={block.style}>
      {/* `contain` makes fixed/absolute descendants resolve against this box and clips overflow. */}
      <div
        className={scope}
        style={{ contain: "layout paint" }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {css && <style dangerouslySetInnerHTML={{ __html: `.${scope}{${css}}` }} />}
    </BlockSection>
  );
}
