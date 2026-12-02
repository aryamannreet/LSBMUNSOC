import type { ReactNode } from "react";
import { HeroFade, HeroLines } from "@/components/motion/HomeMotion";

/**
 * Top band for hub sub-pages. Mirrors the home hero: mono green eyebrow,
 * masked serif headline, light body copy, all on the navy canvas.
 */
export function PageHero({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <section className="relative w-full">
      <div className="mx-auto w-full max-w-[1680px] px-5 pb-12 pt-12 sm:px-8 sm:pb-14 sm:pt-16 lg:px-14 lg:pb-16 lg:pt-20">
        <HeroFade>
          <p className="font-sans text-[13px] font-medium tracking-[0.02em] text-[#B5E582] sm:text-xs">
            {eyebrow}
          </p>
        </HeroFade>
        <HeroLines
          className="mt-4 font-serif text-[clamp(2.25rem,9vw,3.5rem)] font-normal uppercase leading-[0.98] tracking-[-0.02em] text-[#EEF5FC] sm:mt-5 lg:text-[clamp(3rem,5vw,4.75rem)]"
          lines={[{ text: title }]}
        />
        {description && (
          <HeroFade delay={0.3}>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#C6DEF5] md:text-lg">
              {description}
            </p>
          </HeroFade>
        )}
        {children}
      </div>
    </section>
  );
}
