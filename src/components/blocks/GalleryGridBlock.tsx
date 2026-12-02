import type { GalleryGridBlock as GalleryGridConfig } from "@/types/database";
import { BlockSection, EmptyState, itemGridClass, safeHref } from "./shared";

const COLUMNS = {
  2: "grid grid-cols-1 gap-5 sm:grid-cols-2",
  3: "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid grid-cols-2 gap-5 lg:grid-cols-4",
} as const;

export function GalleryGridBlock({ block }: { block: GalleryGridConfig }) {
  const p = block.props;
  const layout = block.style?.layout ?? "3-col-grid";
  const gridClass = p.columns ? COLUMNS[p.columns] : itemGridClass(layout);
  const images = p.images.flatMap((img) => {
    const url = safeHref(img.url);
    return url ? [{ ...img, url }] : [];
  });

  return (
    <BlockSection layout={layout} style={block.style} heading={p.heading}>
      {images.length === 0 ? (
        <EmptyState>Gallery coming soon</EmptyState>
      ) : (
        <div className={gridClass}>
          {images.map((img, i) => (
            <figure key={`${img.url}-${i}`} className="surface-card">
              <div className="aspect-[4/3] w-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element -- editor-supplied remote URL */}
                <img
                  src={img.url}
                  alt={img.alt}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe:hover:scale-[1.03]"
                />
              </div>
              {img.caption && (
                <figcaption className="meta-mono border-t-hairline px-4 py-3 text-ink/70">
                  {img.caption}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      )}
    </BlockSection>
  );
}
