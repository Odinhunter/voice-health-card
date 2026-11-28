import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { Noto_Sans, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";

// Fonts are downloaded at build time and served from our own origin.
const notoSans = Noto_Sans({ variable: "--font-latin", subsets: ["latin"] });
const notoDevanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "600", "700"],
});

export const metadata: Metadata = {
  title: "Voice Health Card",
  description: "Speak the doctor's plan once. Hear it in your language. Show it at the next visit.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0F6B4F",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Render per request so each page gets a fresh CSP nonce (see src/proxy.ts).
  await connection();
  return (
    <html lang="en" className={`${notoSans.variable} ${notoDevanagari.variable}`}>
      <body>{children}</body>
    </html>
  );
}
