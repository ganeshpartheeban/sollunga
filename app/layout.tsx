import type { Metadata, Viewport } from "next";
import "./globals.css";
import { RegisterSW } from "@/components/RegisterSW";

export const metadata: Metadata = {
  title: { default: "Sollunga – tell your story once", template: "%s · Sollunga" },
  description:
    "A voice-first hospital visit for patients who don't read the form. Tamil or Hindi in, English for staff, one shared record from reception to pharmacy. The doctor decides everything.",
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
      <body className="min-h-full flex flex-col">
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
