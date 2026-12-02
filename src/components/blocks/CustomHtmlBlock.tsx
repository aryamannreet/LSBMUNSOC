import sanitize from "sanitize-html";
import type { CustomHtmlCssBlock } from "@/types/database";
import { BlockSection } from "./shared";

/**
 * Editor-supplied HTML is sanitized with sanitize-html (a pure-JS parser, no DOM required, so it
 * runs safely in the serverless runtime; jsdom-based sanitizers crashed there with ERR_REQUIRE_ESM).
 * Scripts, event handlers, embeds, forms, inline `style` attributes and <style> tags are removed.
 */
function sanitizeHtml(html: string): string {
  return sanitize(html, {
    allowedTags: [
      ...sanitize.defaults.allowedTags,
      "img", "figure", "figcaption", "picture", "source", "section", "article", "header",
      "footer", "main", "nav", "aside", "mark", "small", "sub", "sup", "u", "s", "del", "ins",
      "abbr", "time", "details", "summary", "hgroup",
    ],
    allowedAttributes: {
      "*": ["class", "id", "title", "lang", "dir", "role", "aria-*", "data-*"],
      a: ["href", "name", "target", "rel"],
      img: ["src", "srcset", "alt", "width", "height", "loading"],
      source: ["srcset", "media", "type"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan", "scope"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: attribs.target ? { ...attribs, rel: "noopener noreferrer" } : attribs,
      }),
    },
  });
}

/** Neutralizes anything in a declaration value that can fetch a URL or run script. */
function cleanDeclarations(body: string): string {
  return body
    .replace(/\b(url|image-set|image|src|cross-fade|element)\s*\(/gi, "blocked(")
    .replace(/expression\s*\(|javascript:|behavior\s*:|-moz-binding/gi, "blocked");
}

/** Index of the `}` matching the `{` at `open`, ignoring braces inside strings. -1 if unbalanced. */
function findClose(css: string, open: number): number {
  let depth = 0;
  let quote = "";
  for (let i = open; i < css.length; i++) {
    const ch = css[i];
    if (quote) {
      if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) return i;
  }
  return -1;
}

/** Splits a selector list on top-level commas (not those inside `:is(a, b)`). */
function splitSelectors(list: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < list.length; i++) {
    const ch = list[i];
    if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth = Math.max(0, depth - 1);
    else if (ch === "," && depth === 0) {
      out.push(list.slice(start, i));
      start = i + 1;
    }
  }
  out.push(list.slice(start));
  return out.map((s) => s.trim()).filter(Boolean);
}

/**
 * Rebuilds the stylesheet from parsed rules rather than trusting its text, so
 * an editor cannot close the scope with a stray `}` and restyle the site.
 * Only plain `selector { declarations }` rules and one level of `@media` /
 * `@supports` are kept; every selector is prefixed with the block's scope
 * class. Nested rules, other at-rules (@import, @font-face, @keyframes...) and
 * anything unbalanced are dropped.
 */
function scopeRules(css: string, scope: string, allowAt: boolean): string {
  let out = "";
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf("{", i);
    if (open === -1) break; // trailing text with no block
    const close = findClose(css, open);
    if (close === -1) break; // unbalanced: drop the rest
    const prelude = css.slice(i, open).trim();
    const body = css.slice(open + 1, close);
    i = close + 1;
    if (!prelude || /[};]/.test(prelude)) continue;

    if (prelude.startsWith("@")) {
      if (allowAt && /^@(media|supports)\s[\w\s:().,\-/<>=%]+$/i.test(prelude)) {
        const inner = scopeRules(body, scope, false);
        if (inner) out += `${prelude}{${inner}}`;
      }
      continue;
    }
    if (body.includes("{") || body.includes("}")) continue; // nested rule

    const selectors = splitSelectors(prelude).map((s) => `.${scope} ${s}`);
    if (selectors.length === 0) continue;
    out += `${selectors.join(",")}{${cleanDeclarations(body)}}`;
  }
  return out;
}

/**
 * sanitize-html does not process CSS, so stylesheets are parsed and rebuilt.
 * Comments, backslash escapes (defeating `u\72l(` tricks) and `<` (which could
 * close the <style> element) are stripped first, then `scopeRules` scopes every
 * selector to this block and `cleanDeclarations` blocks URL fetches and script.
 */
function sanitizeCss(css: string, scope: string): string {
  const flat = css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\\/g, "")
    .replace(/</g, "");
  return scopeRules(flat, scope, true);
}

export function CustomHtmlBlock({ block }: { block: CustomHtmlCssBlock }) {
  const p = block.props;
  const layout = block.style?.layout ?? "1-col";
  const scope = `cb-${block.id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const html = sanitizeHtml(p.html);
  const css = p.css ? sanitizeCss(p.css, scope) : "";

  return (
    <BlockSection layout={layout} style={block.style}>
      {/* `contain` makes fixed/absolute descendants resolve against this box and clips overflow. */}
      <div
        className={scope}
        style={{ contain: "layout paint" }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {css && <style dangerouslySetInnerHTML={{ __html: css }} />}
    </BlockSection>
  );
}
