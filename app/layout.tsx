import type { Metadata, Viewport } from "next";
import "./globals.css";
import { RegisterSW } from "@/components/RegisterSW";

export const metadata: Metadata = {
  title: { default: "Sollunga – tell your story once", template: "%s · Sollunga" },
  description:
    "A voice-first hospital visit for patients who don't read the form. Any of the 22 scheduled Indian languages in, English for staff, one shared record from reception to pharmacy. The doctor decides everything.",
  applicationName: "Sollunga",
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "Sollunga – tell your story once",
    description: "Voice-first hospital intake, consult and prescription summary in the patient's own language.",
    type: "website",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#b45309",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        {/* Ol Chiki (Santali) and Meetei Mayek (Manipuri) are missing from many system font sets; the
            stylesheet is tiny and the font files download only when those scripts appear on screen. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- this is the App Router root layout, the right place */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Meetei+Mayek&family=Noto+Sans+Ol+Chiki&display=swap" />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
