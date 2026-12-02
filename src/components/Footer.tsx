import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const FOOTER_COLUMNS = [
  {
    code: "01",
    title: "Conferences",
    links: [
      { label: "All Sessions", href: "/conferences" },
      { label: "LegacyMUN 2026", href: "/events/legacymun-2026" },
      { label: "Delegate Registration", href: "/conferences" },
    ],
  },
  {
    code: "02",
    title: "Resources",
    links: [
      { label: "Delegate Guides", href: "/resources" },
      { label: "Rules & Briefs", href: "/resources" },
      { label: "Committees", href: "/conferences" },
    ],
  },
  {
    code: "03",
    title: "Society",
    links: [
      { label: "The Secretariat", href: "/secretariat" },
      { label: "Contact & Inquiries", href: "/contact" },
      { label: "Home", href: "/" },
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="w-full border-t border-[#255A91] bg-[#0B335E] text-[#E8F1FA]">
      <div className="grid divide-y divide-[#255A91] md:grid-cols-2 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Identity Module */}
        <div className="flex flex-col justify-between gap-6 px-6 py-8 sm:gap-8 sm:py-10 md:px-10 lg:col-span-5 lg:px-14 lg:py-12">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-3 font-serif text-2xl font-normal tracking-[-0.02em] text-[#EEF5FC] transition-opacity hover:opacity-90"
            >
              <span>Legacy MUN Society</span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#C6DEF5]">
              Student-led diplomacy, appellate advocacy, and conference operations at Legacy School
              Bangalore.
            </p>
          </div>

          <div>
            <Link
              href="/conferences"
              className="group inline-flex items-center gap-2 rounded-sm bg-[#EEF5FC] px-5 py-3 font-sans text-xs font-bold uppercase tracking-[0.08em] text-[#092C52] transition-colors hover:bg-[#D5E7FA]"
            >
              <span>Register Now</span>
              <ArrowUpRight
                size={14}
                className="transition-transform duration-200 group-hover:translate-x-[2px] group-hover:-translate-y-[2px]"
              />
            </Link>
          </div>
        </div>

        {/* Navigation Modules */}
        <div className="grid divide-y divide-[#255A91] sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:col-span-7">
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.code} className="flex flex-col justify-between px-6 py-8 sm:py-10 md:px-8 lg:py-12">
              <div>
                <h2 className="font-serif text-xl font-normal tracking-[-0.02em] text-[#EEF5FC]">
                  {col.title}
                </h2>
                <ul className="mt-4 sm:mt-5 sm:space-y-1.5">
                  {col.links.map((item) => (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        className="block py-2 font-mono text-[13px] text-[#C6DEF5] transition-colors hover:text-[#B5E582] sm:py-1 sm:text-xs"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 hidden h-px w-8 bg-[#689F38]/80 sm:mt-8 sm:block" />
            </div>
          ))}
        </div>
      </div>

<div className="border-t border-[#255A91] bg-[#072240] px-6 py-4 font-sans text-[13px] font-medium tracking-[0.02em] text-[#9CC5F0] flex flex-col items-start justify-between gap-1 sm:flex-row sm:items-center sm:gap-2 md:px-10 lg:px-14">
  <p>© {new Date().getFullYear()} Legacy MUN Society // Legacy School Bangalore</p>
  <p>Built by Aryamann, Reet, and Taruver Sirsi</p>
</div>
    </footer>
  );
}
