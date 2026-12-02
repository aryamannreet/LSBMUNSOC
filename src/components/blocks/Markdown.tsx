import type { ReactNode } from "react";
import { safeHref } from "./shared";

/**
 * Minimal Markdown → React renderer. It builds React elements directly (never
 * an HTML string), so all text is escaped by React and the only attacker-
 * controlled attribute, link `href`, is restricted by `safeHref`.
 *
 * Supports: #/##/### headings, paragraphs, > pull-quotes, -/* and 1. lists,
 * **bold**, *italic*, [links](url).
 */

const INLINE = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)\s]+\))/g;
const LINK = /^\[([^\]]+)\]\(([^)\s]+)\)$/;

function renderInline(text: string, keyBase: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    const key = `${keyBase}-${i}`;
    if (i % 2 === 0) return part; // plain text between matches
    if (part.startsWith("**")) return <strong key={key}>{renderInline(part.slice(2, -2), key)}</strong>;
    if (part.startsWith("*")) return <em key={key}>{renderInline(part.slice(1, -1), key)}</em>;
    const link = LINK.exec(part);
    if (link) {
      const href = safeHref(link[2]);
      if (!href) return link[1];
      const external = /^https?:\/\//i.test(href);
      return (
        <a
          key={key}
          href={href}
          className="font-medium text-primary underline decoration-transparent decoration-2 underline-offset-4 transition-colors duration-200 hover:decoration-[var(--theme-accent)]"
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {link[1]}
        </a>
      );
    }
    return part;
  });
}

export function renderMarkdown(source: string): ReactNode[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const out: ReactNode[] = [];
  let n = 0;
  const key = () => `md-${n++}`;

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      const k = key();
      const small = heading[1].length === 3;
      out.push(
        small ? (
          <h4 key={k} className="mb-3 mt-8 font-serif text-xl font-normal text-ink">
            {renderInline(heading[2], k)}
          </h4>
        ) : (
          <h3 key={k} className="mb-4 mt-10 font-serif text-2xl font-normal text-primary">
            {renderInline(heading[2], k)}
          </h3>
        ),
      );
      i++;
      continue;
    }

    if (line.startsWith(">")) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) {
        quote.push(lines[i].replace(/^>\s?/, ""));
        i++;
      }
      const k = key();
      out.push(
        <blockquote
          key={k}
          className="my-8 break-inside-avoid border-l-[3px] py-1 pl-6 font-serif text-2xl italic leading-snug text-ink"
          style={{ borderColor: "var(--theme-accent)" }}
        >
          {renderInline(quote.join(" ").trim(), k)}
        </blockquote>,
      );
      continue;
    }

    const bullet = /^\s*[-*]\s+/;
    const ordered = /^\s*\d+[.)]\s+/;
    if (bullet.test(line) || ordered.test(line)) {
      const isOrdered = ordered.test(line);
      const re = isOrdered ? ordered : bullet;
      const items: string[] = [];
      while (i < lines.length && re.test(lines[i])) {
        items.push(lines[i].replace(re, ""));
        i++;
      }
      const k = key();
      const children = items.map((item, j) => <li key={`${k}-${j}`}>{renderInline(item, `${k}-${j}`)}</li>);
      out.push(
        isOrdered ? (
          <ol key={k} className="mb-5 list-decimal space-y-2 pl-6">
            {children}
          </ol>
        ) : (
          <ul key={k} className="mb-5 list-disc space-y-2 pl-6">
            {children}
          </ul>
        ),
      );
      continue;
    }

    // Paragraph: gather until blank line or another block starter.
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,3})\s+/.test(lines[i]) &&
      !lines[i].startsWith(">") &&
      !bullet.test(lines[i]) &&
      !ordered.test(lines[i])
    ) {
      para.push(lines[i].trim());
      i++;
    }
    const k = key();
    out.push(
      <p key={k} className="mb-5">
        {renderInline(para.join(" "), k)}
      </p>,
    );
  }

  return out;
}
