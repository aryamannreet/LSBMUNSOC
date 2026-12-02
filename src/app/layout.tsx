import type { Metadata } from "next";
import { Gloock, Schibsted_Grotesk, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

// Gloock ships a single weight (400): never apply font-bold to it.
const gloock = Gloock({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-gloock",
  display: "swap",
});

const schibsted = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-schibsted",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://lsbmun.org"),
  title: {
    default: "Legacy MUN Society",
    template: "%s | Legacy MUN Society",
  },
  description:
    "Model UN, Moot Court and Intra-MUN at Legacy School Bangalore: conferences, resources and the people behind them.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${gloock.variable} ${schibsted.variable} ${ibmPlexMono.variable}`}
    >
      <body className="min-h-screen bg-[#092C52] font-sans text-[#E8F1FA] antialiased selection:bg-[#689F38] selection:text-[#072240]">
        {children}
      </body>
    </html>
  );
}