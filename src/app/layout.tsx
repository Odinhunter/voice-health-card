import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import {
  Instrument_Sans,
  Noto_Sans,
  Noto_Sans_Bengali,
  Noto_Sans_Devanagari,
  Noto_Sans_Gujarati,
  Noto_Sans_Oriya,
  Noto_Sans_Tamil,
  Noto_Sans_Telugu,
} from "next/font/google";
import "./globals.css";

// Fonts are downloaded at build time and served from our own origin. Only the
// Latin and Devanagari fonts are preloaded; the others load when first used.
const latin = Noto_Sans({ variable: "--font-latin", subsets: ["latin"] });
const devanagari = Noto_Sans_Devanagari({ variable: "--font-devanagari", subsets: ["devanagari"], weight: ["400", "600", "700"] });
const bengali = Noto_Sans_Bengali({ variable: "--font-bengali", subsets: ["bengali"], weight: ["400", "600", "700"], preload: false });
const tamil = Noto_Sans_Tamil({ variable: "--font-tamil", subsets: ["tamil"], weight: ["400", "600", "700"], preload: false });
const telugu = Noto_Sans_Telugu({ variable: "--font-telugu", subsets: ["telugu"], weight: ["400", "600", "700"], preload: false });
// Headings on the front page only.
const display = Instrument_Sans({ variable: "--font-display", subsets: ["latin"], weight: ["500", "600"] });
const gujarati = Noto_Sans_Gujarati({ variable: "--font-gujarati", subsets: ["gujarati"], weight: ["400", "600", "700"], preload: false });
const oriya = Noto_Sans_Oriya({ variable: "--font-oriya", subsets: ["oriya"], weight: ["400", "600", "700"], preload: false });

export const metadata: Metadata = {
  title: "Voice Health Card",
  description: "Speak the doctor's plan once. Hear it in your language. Show it at the next visit.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets the app draw under the notch; screens pad themselves with env(safe-area-inset-*).
  viewportFit: "cover",
  // The Android keyboard shrinks the layout, so pinned buttons stay above it.
  interactiveWidget: "resizes-content",
  themeColor: "#ffffff",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Render per request so each page gets a fresh CSP nonce (see src/proxy.ts).
  await connection();
  const fonts = [latin, devanagari, bengali, tamil, telugu, oriya, gujarati, display].map((f) => f.variable).join(" ");
  return (
    <html lang="en" className={fonts}>
      <body>{children}</body>
    </html>
  );
}
