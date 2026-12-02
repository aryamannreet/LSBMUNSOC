import { Footer } from "@/components/Footer";
import { Suspense, type ReactNode } from "react";
import { Navbar } from "@/components/Navbar";
import { NavbarServer } from "@/components/NavbarServer";

/**
 * Public hub pages only. The Navbar reads usePathname(), which is runtime data
 * on routes with dynamic params, so it is kept off /events/[slug] and /admin,
 * which have their own chrome.
 */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={<Navbar />}>
        <NavbarServer />
      </Suspense>
      {children}
      <Footer />
    </>
  );
}
